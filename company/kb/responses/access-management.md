# Access Management

Customer inquiry responses for the Access Management domain.

## Do you support single sign-on (SSO) via SAML?

<!-- id: BRI-AM-01 -->

**Short:** Yes.

**Long:**

Ledgerline supports SAML 2.0 single sign-on with any standards-compliant identity provider. Enterprise administrators can enforce SSO so that password login is disabled for their organization. Just-in-time provisioning is supported, and SCIM provisioning is available on Enterprise plans.

**Aliases:** SAML, SSO, single sign on, identity provider integration, Okta integration, Entra ID integration, enforce SSO

**Links:**
- https://brindlow.example/security

---

## Do you support SCIM provisioning and automatic deprovisioning?

<!-- id: BRI-AM-02 -->

**Short:** Yes, on Enterprise plans.

**Long:**

SCIM 2.0 provisioning is available on Enterprise plans. When a user is deactivated in the customer's identity provider, the corresponding Ledgerline account is deactivated and active sessions are revoked within minutes.

**Aliases:** SCIM, automated provisioning, deprovisioning, user lifecycle, offboarding users

---

## Is multi-factor authentication required for your employees?

<!-- id: BRI-AM-03 -->

**Short:** Yes.

**Long:**

All Brindlow employees authenticate through a central identity provider with phishing-resistant multi-factor authentication enforced. Access to production systems additionally requires a hardware security key and is limited to named on-call engineers through time-bound, approved grants.

**Aliases:** MFA for staff, employee MFA, two-factor for employees, privileged access, production access

---

## Do you provide audit logs to customers?

<!-- id: BRI-AM-04 -->

**Short:** Yes.

**Long:**

Ledgerline records administrative and data-access events for each customer organization. Administrators can view and export audit logs from the admin console, and Enterprise plans can stream them to a customer SIEM. Audit log entries are retained for 12 months.

**Aliases:** audit trail, activity logs, SIEM export, log export, admin logs

**Links:**
- https://brindlow.example/security

---

## How often do you review employee access?

<!-- id: BRI-AM-05 -->

**Short:** Quarterly, with production access reviewed monthly.

**Long:**

Access to internal systems is reviewed quarterly by system owners. Production and customer-data access is reviewed monthly. Reviews are evidenced as part of the SOC 2 Type II examination.

**Aliases:** access review, user access review cadence, periodic access review, entitlement review
