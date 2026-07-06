import { sprintVelocityRepository } from '@/repositories/sprintVelocity.repository';

export const velocityService = {
  async getProjectVelocityStats(projectId: string) {
    const velocities = await sprintVelocityRepository.findByProject(projectId);

    // Calculate averages based on last 3 completed sprints
    const completedVelocities = velocities
      .filter((v) => v.completedPoints > 0)
      .sort((a, b) => (a.createdAt.getTime() - b.createdAt.getTime()));

    const lastThree = completedVelocities.slice(-3);
    const averageVelocity =
      lastThree.length > 0
        ? lastThree.reduce((acc, v) => acc + v.completedPoints, 0) / lastThree.length
        : 0;

    const velocityTrend = velocities.map((v) => ({
      sprintId: v.sprintId,
      committed: v.committedPoints,
      completed: v.completedPoints,
    }));

    return {
      averageVelocity,
      velocitiesCount: velocities.length,
      velocityTrend,
      forecastVelocity: averageVelocity || 20, // Default forecast fallback points
    };
  },
};
