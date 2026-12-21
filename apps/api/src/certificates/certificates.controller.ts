import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { AppError } from "../common/app-error";
import type { AuthUser } from "../common/auth-types";
import { CurrentUser, OptionalUser, Public, RateLimit, Roles } from "../common/decorators";
import { isReferenceFormat } from "../common/utils/reference";
import { CertificatesService } from "./certificates.service";

function parseReference(reference: string): string {
  const normalized = reference.toUpperCase();
  if (!isReferenceFormat(normalized)) throw AppError.notFound("We could not find that report.");
  return normalized;
}

@ApiTags("Resolution certificates")
@Controller("reports/:reference/certificates")
export class CertificatesController {
  constructor(private readonly certificates: CertificatesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "Stellar certificates recorded for a report's verified resolutions." })
  list(@Param("reference") reference: string, @OptionalUser() viewer: AuthUser | undefined) {
    return this.certificates.list(parseReference(reference), viewer);
  }

  @Public()
  @RateLimit(30, 600)
  @Get(":id/verification")
  @ApiOperation({ summary: "Check a certificate against Stellar Testnet transaction history." })
  verify(
    @Param("reference") reference: string,
    @Param("id", ParseUUIDPipe) id: string,
    @OptionalUser() viewer: AuthUser | undefined
  ) {
    return this.certificates.verify(parseReference(reference), id, viewer);
  }

  @ApiCookieAuth()
  @Roles("MODERATOR", "ADMIN")
  @RateLimit(10, 600)
  @HttpCode(200)
  @Post(":id/retry")
  @ApiOperation({ summary: "Retry anchoring a pending or failed certificate (staff only)." })
  retry(
    @CurrentUser() user: AuthUser,
    @Param("reference") reference: string,
    @Param("id", ParseUUIDPipe) id: string
  ) {
    return this.certificates.retry(user, parseReference(reference), id);
  }
}
