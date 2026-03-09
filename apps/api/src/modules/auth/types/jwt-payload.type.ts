import { Role } from "../../../common/types/role.enum";

export type JwtPayload = {
  sub: string;
  roles: Role[];
  tokenType: "access" | "refresh";
};
