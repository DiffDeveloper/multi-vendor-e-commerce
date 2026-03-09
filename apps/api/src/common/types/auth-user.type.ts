import { Role } from "./role.enum";

export type AuthUser = {
  id: string;
  roles: Role[];
};
