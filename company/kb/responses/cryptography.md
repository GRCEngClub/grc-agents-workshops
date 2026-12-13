# Cryptography

Customer inquiry responses for the Cryptography domain.

## Is customer data encrypted at rest?

<!-- id: BRI-CR-01 -->

**Short:** Yes.

**Long:**

Customer data is encrypted at rest using AES-256. Database volumes, object storage, and backups are all encrypted. Encryption keys are managed in the cloud provider's key management service with automatic rotation and access restricted to the platform service roles.

**Aliases:** encryption at rest, data at rest encryption, AES-256, are backups encrypted, disk encryption

**Links:**
- https://brindlow.example/security

---

## Is data encrypted in transit?

<!-- id: BRI-CR-02 -->

**Short:** Yes.

**Long:**

All traffic between customers and Ledgerline uses TLS 1.2 or higher, with TLS 1.3 preferred. Internal service-to-service traffic is also encrypted. HTTP Strict Transport Security is enforced on all public endpoints.

**Aliases:** encryption in transit, TLS, HTTPS, TLS 1.2, TLS 1.3, HSTS

---

## Do you support customer-managed encryption keys (CMEK or BYOK)?

<!-- id: BRI-CR-03 -->

**Short:** Not currently.

**Long:**

Ledgerline does not currently offer customer-managed encryption keys. All customer data is encrypted at rest with keys managed by Brindlow in the cloud provider's key management service. Customer-managed keys are on the product roadmap; the account team can share the current timeline under NDA.

**Aliases:** CMEK, BYOK, bring your own key, customer managed keys, hold your own key, HYOK

---

## How are encryption keys managed and rotated?

<!-- id: BRI-CR-04 -->

**Short:** Keys are held in a managed KMS with automatic annual rotation.

**Long:**

Encryption keys are generated and stored in the cloud provider's key management service, backed by FIPS 140-2 validated hardware security modules. Keys are rotated automatically at least annually. Key usage is logged and access is limited to platform service roles; no individual has standing access to key material.

**Aliases:** key management, key rotation, KMS, HSM, FIPS 140-2, who has access to keys
