import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AuthUser } from "../../../common/types/auth-user.type";
import { JwtPayload } from "../types/jwt-payload.type";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>("JWT_ACCESS_SECRET", "replace_me_access")
    });
  }

  validate(payload: JwtPayload): AuthUser {
    if (payload.tokenType !== "access") {
      throw new UnauthorizedException("Invalid token type");
    }

    return {
      id: payload.sub,
      roles: payload.roles
    };
  }
}
