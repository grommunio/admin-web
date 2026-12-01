import { BaseUser } from "./users";

export type Permission = "" |
  "SystemAdmin" |
  "ResetPasswd" |
  "DomainAdminRO" |
  "DomainAdmin" |
  "SystemAdminRO" |
  "OrgAdmin" |
  "DomainPurge";

export type RolePermissionParams = "" | {
  ID: string | number;
  publicFolders?: boolean;
}

export type RolePermission = {
  ID: number;
  params: RolePermissionParams;
  permission: Permission;
}

export type BaseRole = {
  ID: number;
  name: string;
}

export type Role = BaseRole & {
  description: string;
  permissions?: RolePermission[];
  users: BaseUser[];
}

export type RoleListItem = Omit<Role, 'domains'>;
export type NewRole = {
  name: string;
  description: string;
  users: number[];
  permissions: {
    permission: Permission,
    params: RolePermissionParams
  }[];
}
export type UpdateRole = BaseRole & {
  description: string;
  permissions: Omit<RolePermission, 'ID'>[];
  users: number[];
};
