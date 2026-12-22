# Stellar resolution certificates

How Sidewalk's optional resolution certificates work in detail, how to verify one independently, and the verified synthetic Testnet examples. The overview, lifecycle, configuration and local setup are in the [README](../README.md#stellar-resolution-certificates).

Certificates are limited to **Stellar Testnet**. A certificate proves that Sidewalk's publisher account submitted a digest to Stellar Testnet and when the ledger accepted it. It does not prove on its own that a repair happened or that photographs are truthful.

## What is published

One native `Manage Data` operation per certificate: key `sidewalk.cert.v1`, value the 32-byte SHA-256 digest of the certificate text (the `payload` field of the certificate). The text is a fixed-order JSON string with these fields and no personal data:

`schema`, `network`, `reportReference`, `eventId`, `verifiedAt` and `evidenceSha256` (the SHA-256 hashes of the resolution photographs, sorted). The code is in [`certificate-payload.ts`](../apps/api/src/certificates/certificate-payload.ts).

## Verify a certificate independently

You need the certificate's `payload`, `digest`, `transactionHash` and `publisherPublicKey`, which the public list endpoint returns: `GET /api/v1/reports/{reference}/certificates`.

1. Hash the `payload` string exactly as returned, with no added newline. The SHA-256 must equal `digest`:

   ```bash
   printf %s '<payload>' | shasum -a 256
   ```

2. Open `https://stellar.expert/explorer/testnet/tx/{transactionHash}`, or fetch the operations from Horizon:

   ```bash
   curl -s https://horizon-testnet.stellar.org/transactions/{transactionHash}/operations
   ```

3. Confirm that the transaction succeeded, that its source account is `publisherPublicKey`, and that it has a `manage_data` operation named `sidewalk.cert.v1`.
4. Horizon shows the operation's value in base64. Decoded to hexadecimal it must equal `digest`:

   ```bash
   echo '<value from Horizon>' | base64 -d | xxd -p -c 32
   ```

The publisher account keeps a single data entry that each certificate overwrites, so always check the specific transaction, never the account's current data value. Sidewalk's own check, `GET /api/v1/reports/{reference}/certificates/{id}/verification`, does the same comparison against the stored transaction hash and returns `MATCH`, `MISMATCH`, `UNAVAILABLE` or `NOT_ANCHORED`.

## Verified synthetic Testnet examples

These two certificates were produced from **synthetic** reports ("Synthetic demo: pothole on a test street": no real people, places or data) during development on 20 and 21 December 2026. Both were published by the Testnet account `GAIDB4LXKLYGDKQDKMXMDEAQUREGUQWM6RU3COZQCH55M6J7SXAQUJDZ`, and each is a single `manage_data` operation named `sidewalk.cert.v1`. Each was checked on Horizon: the transaction succeeded, its source is the publisher account, and the written value equals the SHA-256 of the certificate text. Sidewalk's verification endpoint returned `MATCH` for both when they were made.

| Transaction                                                                                                                                                                                        | Digest (SHA-256)                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [`3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515`](https://stellar.expert/explorer/testnet/tx/3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515) (ledger 6348915) | `cebc81238dab1807f395dfe51db113ce296558b1e120dbd4c4fc170e7465a5de` |
| [`6fdc57d7bfb0047c7c2ec72f743d2c18548a15321a8908a1c4e6f29d77bc06e6`](https://stellar.expert/explorer/testnet/tx/6fdc57d7bfb0047c7c2ec72f743d2c18548a15321a8908a1c4e6f29d77bc06e6) (ledger 6364513) | `d4a920ca36b3fa41c30604f0f6d281f942d34aedb602dda4791dd2e9b0de082f` |

### Certificate text

Each block is the exact text behind the digest above it. It is a single line with no trailing newline; copy it as written.

First certificate (`cebc8123…`):

```text
{"schema":"sidewalk.resolution-certificate/v1","network":"testnet","reportReference":"SW-QZ5XXX","eventId":"70db5249-9bf0-4c25-8ec0-5a4b245aabd0","verifiedAt":"2026-12-20T12:03:45.141Z","evidenceSha256":["4933afbc669cee3e9734ff7e5e9a51177bac662bae9ff6c9f11ac677f29e1e80"]}
```

Second certificate (`d4a920ca…`):

```text
{"schema":"sidewalk.resolution-certificate/v1","network":"testnet","reportReference":"SW-A0PCSE","eventId":"6ffa6d3d-232f-4f3d-a63e-87e2b43174d0","verifiedAt":"2026-12-21T09:43:35.050Z","evidenceSha256":["4933afbc669cee3e9734ff7e5e9a51177bac662bae9ff6c9f11ac677f29e1e80"]}
```

The local databases that held these reports were disposable and are not part of this repository. Because Stellar resets Testnet from time to time, these transactions may eventually disappear from it.
