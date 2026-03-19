import { prisma } from "./prisma";

/**
 * 获取用户在指定部门的角色
 */
export async function getUserDepartmentRoles(
  userId: string,
  departmentId: string
) {
  return await prisma.userDepartmentRole.findMany({
    where: {
      userId,
      departmentId,
    },
    include: {
      departmentRole: {
        include: {
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });
}

/**
 * 获取用户在所有部门的角色
 */
export async function getUserAllDepartmentRoles(userId: string) {
  return await prisma.userDepartmentRole.findMany({
    where: { userId },
    include: {
      departmentRole: {
        include: {
          department: true,
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });
}

/**
 * 获取用户的所有权限（去重）
 */
export async function getUserPermissions(userId: string) {
  const roles = await getUserAllDepartmentRoles(userId);

  const permissionsMap = new Map<string, any>();

  roles.forEach((userRole) => {
    userRole.departmentRole.rolePermissions.forEach((rp) => {
      if (!permissionsMap.has(rp.permission.id)) {
        permissionsMap.set(rp.permission.id, rp.permission);
      }
    });
  });

  return Array.from(permissionsMap.values());
}

/**
 * 检查用户是否有指定权限
 */
export async function userHasPermission(
  userId: string,
  permissionName: string
): Promise<boolean> {
  const permissions = await getUserPermissions(userId);
  return permissions.some((p) => p.name === permissionName);
}

/**
 * 检查用户是否有指定权限（多个权限任一即可）
 */
export async function userHasAnyPermission(
  userId: string,
  permissionNames: string[]
): Promise<boolean> {
  const permissions = await getUserPermissions(userId);
  return permissions.some((p) => permissionNames.includes(p.name));
}

/**
 * 检查用户是否有指定权限（所有权限都需要）
 */
export async function userHasAllPermissions(
  userId: string,
  permissionNames: string[]
): Promise<boolean> {
  const permissions = await getUserPermissions(userId);
  const userPermissionNames = permissions.map((p) => p.name);
  return permissionNames.every((name) => userPermissionNames.includes(name));
}

/**
 * 获取用户在项目中的权限（基于项目使用部门）
 */
export async function getUserProjectPermissions(
  userId: string,
  projectId: string
) {
  // 获取项目使用的部门
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      departments: {
        include: {
          department: true,
        },
      },
    },
  });

  if (!project) {
    return [];
  }

  const departmentIds = project.departments.map((pd) => pd.departmentId);

  // 获取用户在这些部门中的角色
  const userRoles = await prisma.userDepartmentRole.findMany({
    where: {
      userId,
      departmentId: { in: departmentIds },
    },
    include: {
      departmentRole: {
        include: {
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  // 去重权限
  const permissionsMap = new Map<string, any>();
  userRoles.forEach((userRole) => {
    userRole.departmentRole.rolePermissions.forEach((rp) => {
      if (!permissionsMap.has(rp.permission.id)) {
        permissionsMap.set(rp.permission.id, rp.permission);
      }
    });
  });

  return Array.from(permissionsMap.values());
}

/**
 * 检查用户在项目中是否有指定权限
 */
export async function userHasProjectPermission(
  userId: string,
  projectId: string,
  permissionName: string
): Promise<boolean> {
  const permissions = await getUserProjectPermissions(userId, projectId);
  return permissions.some((p) => p.name === permissionName);
}
