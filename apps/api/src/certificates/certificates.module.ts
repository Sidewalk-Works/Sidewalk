import { Module } from "@nestjs/common";
import { CertificatesController } from "./certificates.controller";
import { CertificatesService } from "./certificates.service";
import { HorizonStellarGateway, STELLAR_GATEWAY } from "./stellar.gateway";

@Module({
  controllers: [CertificatesController],
  providers: [CertificatesService, { provide: STELLAR_GATEWAY, useClass: HorizonStellarGateway }],
  exports: [CertificatesService]
})
export class CertificatesModule {}
