import { Inject, Injectable } from "@nestjs/common";
import { Horizon, type Transaction, type TransactionBuilder } from "@stellar/stellar-sdk";
import { APP_ENV, type AppEnv } from "../config/env";

/** An account as the transaction builder needs it: its address and current sequence number. */
export type SourceAccount = ConstructorParameters<typeof TransactionBuilder>[0];

export interface LedgerTransaction {
  successful: boolean;
  sourceAccount: string;
}

export interface LedgerDataOperation {
  name: string;
  /** Decoded value bytes; null when the operation deleted the entry. */
  value: Buffer | null;
  sourceAccount: string;
}

/** The only Stellar network calls the application makes. Tests replace this so they never touch the network. */
export interface StellarGateway {
  networkPassphrase(): Promise<string>;
  loadAccount(publicKey: string): Promise<SourceAccount>;
  submit(tx: Transaction): Promise<void>;
  /** Null when the ledger history has no such transaction. */
  getTransaction(hash: string): Promise<LedgerTransaction | null>;
  getDataOperations(hash: string): Promise<LedgerDataOperation[]>;
}

export const STELLAR_GATEWAY = Symbol("STELLAR_GATEWAY");

const REQUEST_TIMEOUT_MS = 20_000;

export class StellarTimeoutError extends Error {
  override name = "StellarTimeoutError";
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new StellarTimeoutError()), REQUEST_TIMEOUT_MS);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

@Injectable()
export class HorizonStellarGateway implements StellarGateway {
  private readonly server: Horizon.Server;

  constructor(@Inject(APP_ENV) env: AppEnv) {
    this.server = new Horizon.Server(env.STELLAR_HORIZON_URL);
  }

  async networkPassphrase(): Promise<string> {
    return (await withTimeout(this.server.root())).network_passphrase;
  }

  loadAccount(publicKey: string): Promise<SourceAccount> {
    return withTimeout(this.server.loadAccount(publicKey));
  }

  async submit(tx: Transaction): Promise<void> {
    await withTimeout(this.server.submitTransaction(tx, { skipMemoRequiredCheck: true }));
  }

  async getTransaction(hash: string): Promise<LedgerTransaction | null> {
    try {
      const record = await withTimeout(this.server.transactions().transaction(hash).call());
      return { successful: record.successful, sourceAccount: record.source_account };
    } catch (e) {
      if ((e as { response?: { status?: number } }).response?.status === 404) return null;
      throw e;
    }
  }

  async getDataOperations(hash: string): Promise<LedgerDataOperation[]> {
    const page = await withTimeout(this.server.operations().forTransaction(hash).limit(100).call());
    return page.records.flatMap((op) => {
      if (op.type !== "manage_data") return [];
      const data = op as unknown as { name: string; value?: unknown; source_account: string };
      return [
        {
          name: data.name,
          // Horizon returns the value base64 encoded.
          value: typeof data.value === "string" ? Buffer.from(data.value, "base64") : null,
          sourceAccount: data.source_account
        }
      ];
    });
  }
}
