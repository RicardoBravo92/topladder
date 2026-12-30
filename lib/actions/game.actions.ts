'use server';

import { connectToDatabase } from '@/lib/database';
import { getCurrentBackendUser } from '@/lib/auth';
import Bench from '@/lib/models/bench.model';
import Group from '@/lib/models/group.model';
import Queue from '@/lib/models/queue.model';
import Match from '@/lib/models/match.model';
import User from '@/lib/models/user.model';
import Reunion from '@/lib/models/reunion.model';
import {
  CreateGroupSchema,
  StartMatchSchema,
  FinishMatchSchema,
  LeaveQueueSchema,
  ReunionIdSchema,
} from '@/lib/validation';
import {
  toUserGroupDto,
  toMatchDto,
  type ReunionStatsDto,
} from '@/lib/types';

async function requireReunionAdmin(reunionId: string) {
  await connectToDatabase();
  const user = await getCurrentBackendUser();
  const reunion = await Reunion.findById(reunionId);
  if (!reunion) throw new Error('Reunion not found');
  if (reunion.admin.toString() !== user._id.toString()) {
    throw new Error('Unauthorized: Only the admin can perform this action');
  }
  return user;
}

export async function createGroup(reunionId: string, playerIds: string[]) {
  const parsed = CreateGroupSchema.parse({ reunionId, playerIds });
  const user = await getCurrentBackendUser();

  try {
    await connectToDatabase();

    const bench = await Bench.findOne({ reunion: parsed.reunionId });
    if (!bench) throw new Error('Bench not found');

    const areAllOnBench = parsed.playerIds.every((pid) =>
      bench.players.some((bp: { toString: () => string }) => bp.toString() === pid),
    );
    if (!areAllOnBench) {
      throw new Error('Some players are no longer on the bench.');
    }

    const isUserInPlayers = parsed.playerIds.includes(user._id.toString());
    if (!isUserInPlayers) {
      throw new Error('You must be one of the players in the group');
    }

    const players = await User.find({ _id: { $in: parsed.playerIds } }).lean();
    const generatedName = players.map((p) => p.username).join(' & ');

    bench.players = bench.players.filter(
      (p: { toString: () => string }) => !parsed.playerIds.includes(p.toString()),
    );
    await bench.save();

    const group = await Group.create({
      reunion: parsed.reunionId,
      name: generatedName || 'New Group',
      members: parsed.playerIds,
    });

    const queue = await Queue.findOne({ reunion: parsed.reunionId });
    if (queue && !queue.groups.includes(group._id)) {
      queue.groups.push(group._id);
      await queue.save();
    }

    const populatedGroup = await Group.findById(group._id)
      .populate('members')
      .lean();
    return toUserGroupDto(populatedGroup!);
  } catch (error) {
    console.error('Error creating group:', error);
    throw error;
  }
}

export async function startMatch(reunionId: string) {
  const parsed = StartMatchSchema.parse({ reunionId });
  await requireReunionAdmin(parsed.reunionId);

  try {
    await connectToDatabase();

    const activeMatch = await Match.findOne({
      reunion: parsed.reunionId,
      status: 'playing',
    });
    if (activeMatch) throw new Error('Match already in progress');

    const queue = await Queue.findOne({ reunion: parsed.reunionId });
    if (!queue || queue.groups.length < 2)
      throw new Error('Not enough groups in queue to start');

    const groupA = queue.groups.shift();
    const groupB = queue.groups.shift();
    await queue.save();

    const match = await Match.create({
      reunion: parsed.reunionId,
      groupA,
      groupB,
      status: 'playing',
    });

    const populatedMatch = await Match.findById(match._id)
      .populate({ path: 'groupA', populate: { path: 'members' } })
      .populate({ path: 'groupB', populate: { path: 'members' } })
      .lean();

    return toMatchDto(populatedMatch!);
  } catch (error) {
    console.error('Error starting match:', error);
    throw error;
  }
}

export async function finishMatch(matchId: string, winnerGroupId: string) {
  const parsed = FinishMatchSchema.parse({ matchId, winnerGroupId });
  const user = await getCurrentBackendUser();

  try {
    await connectToDatabase();

    const match = await Match.findById(parsed.matchId);
    if (!match) throw new Error('Match not found');
    if (match.status === 'finished') throw new Error('Match already finished');

    const isValidGroup =
      match.groupA.toString() === parsed.winnerGroupId ||
      match.groupB.toString() === parsed.winnerGroupId;
    if (!isValidGroup) throw new Error('Winner must be one of the match groups');

    const [reunion, groupA, groupB] = await Promise.all([
      Reunion.findById(match.reunion),
      Group.findById(match.groupA),
      Group.findById(match.groupB),
    ]);
    if (!reunion) throw new Error('Reunion not found');

    const isAdmin = reunion.admin.toString() === user._id.toString();
    const isInMatch = [groupA, groupB].some((g) =>
      g?.members.some((m: { toString: () => string }) => m.toString() === user._id.toString()),
    );
    if (!isAdmin && !isInMatch) {
      throw new Error('Unauthorized: Only the admin or match participants can finish this match');
    }

    match.status = 'finished';
    match.winner = parsed.winnerGroupId;
    match.endedAt = new Date();
    await match.save();

    const loserGroupId =
      match.groupA.toString() === parsed.winnerGroupId ? match.groupB : match.groupA;

    const queue = await Queue.findOne({ reunion: match.reunion });
    if (!queue) return;

    if (queue.groups.length > 0) {
      const nextOpponent = queue.groups.shift()!;
      queue.groups.push(loserGroupId);
      await Match.create({
        reunion: match.reunion,
        groupA: parsed.winnerGroupId,
        groupB: nextOpponent,
        status: 'playing',
      });
      await queue.save();
    } else {
      queue.groups.push(parsed.winnerGroupId, loserGroupId);
      await queue.save();
    }
  } catch (error) {
    console.error('Error finishing match:', error);
    throw error;
  }
}

export async function leaveQueue(reunionId: string, groupId: string) {
  const parsed = LeaveQueueSchema.parse({ reunionId, groupId });
  const user = await getCurrentBackendUser();

  try {
    await connectToDatabase();

    const [group, reunion] = await Promise.all([
      Group.findById(parsed.groupId),
      Reunion.findById(parsed.reunionId),
    ]);
    if (!group) throw new Error('Group not found');

    const isAdmin = reunion?.admin.toString() === user._id.toString();
    const isMember = group.members.some(
      (m: { toString: () => string }) => m.toString() === user._id.toString(),
    );
    if (!isMember && !isAdmin) {
      throw new Error('Unauthorized: You are not a member of this group');
    }

    const queue = await Queue.findOne({ reunion: parsed.reunionId });
    if (queue) {
      queue.groups = queue.groups.filter((g: { toString: () => string }) => g.toString() !== parsed.groupId);
      await queue.save();
    }

    const bench = await Bench.findOne({ reunion: parsed.reunionId });
    if (bench) {
      group.members.forEach((memberId: { toString: () => string }) => {
        const isAlreadyOnBench = bench.players.some((p: { toString: () => string }) => p.toString() === memberId.toString());
        if (!isAlreadyOnBench) {
          bench.players.push(memberId);
        }
      });
      await bench.save();
    }

    await Group.findByIdAndDelete(parsed.groupId);
  } catch (error) {
    console.error('Error leaving queue:', error);
    throw error;
  }
}

export async function getReunionStats(
  reunionId: string,
): Promise<ReunionStatsDto> {
  const parsed = ReunionIdSchema.parse({ reunionId });

  try {
    await connectToDatabase();

    const matches = await Match.find({
      reunion: parsed.reunionId,
      status: 'finished',
    })
      .sort({ endedAt: -1, createdAt: -1 })
      .limit(50)
      .populate('groupA groupB')
      .lean();

    const statsMap = new Map<
      string,
      { groupId: string; name: string; wins: number; losses: number }
    >();

    const ensureEntry = (group: { _id: { toString(): string }; name: string } | null) => {
      if (!group) return null;
      const id = group._id.toString();
      if (!statsMap.has(id)) {
        statsMap.set(id, { groupId: id, name: group.name, wins: 0, losses: 0 });
      }
      return statsMap.get(id)!;
    };

    const history = matches.map((m) => {
      const groupA = m.groupA as { _id: { toString(): string }; name: string } | null;
      const groupB = m.groupB as { _id: { toString(): string }; name: string } | null;
      const winnerId = m.winner?.toString() ?? null;

      const entryA = ensureEntry(groupA);
      const entryB = ensureEntry(groupB);

      let winnerName: string | null = null;
      if (winnerId && groupA && groupA._id.toString() === winnerId) {
        winnerName = groupA.name;
        if (entryA) entryA.wins += 1;
        if (entryB) entryB.losses += 1;
      } else if (winnerId && groupB && groupB._id.toString() === winnerId) {
        winnerName = groupB.name;
        if (entryB) entryB.wins += 1;
        if (entryA) entryA.losses += 1;
      }

      return {
        _id: m._id.toString(),
        groupAName: groupA?.name ?? 'Removed',
        groupBName: groupB?.name ?? 'Removed',
        winnerName,
        endedAt: m.endedAt ? new Date(m.endedAt).toISOString() : null,
      };
    });

    const leaderboard = Array.from(statsMap.values()).sort(
      (a, b) => b.wins - a.wins || a.losses - b.losses,
    );

    return { history, leaderboard };
  } catch (error) {
    console.error('Error getting reunion stats:', error);
    return { history: [], leaderboard: [] };
  }
}
