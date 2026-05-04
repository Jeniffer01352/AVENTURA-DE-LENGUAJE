# Security Specification - Aventura del Lenguaje

## 1. Data Invariants
- A `Child` must always be associated with a `therapistId`.
- Only the `Therapist` who owns a `Child` document can update or delete it.
- `Sessions` belong to a `Child` and must be created with valid `childId` and `therapistId`.
- `LiveCommands` are ephemeral and act as a bridge between Therapist and Child.

## 2. The "Dirty Dozen" Payloads (Denial Tests)
1. **Identity Spoofing**: Attempt to create a therapist profile with a different UID than the authenticated user.
2. **Privilege Escalation**: Attempt to update a Child's `therapistId` to take ownership.
3. **Ghost Fields**: Attempt to add `isAdmin: true` to a Therapist document.
4. **ID Poisoning**: Attempt to create a Child with a 2MB string as ID.
5. **Orphaned Writes**: Attempt to create a Session for a non-existent Child.
6. **Relational Bypass**: A Therapist attempting to read sessions of a child they don't own.
7. **Action Skip**: Attempting to finish a session without the required `correctCount` or `timeSpent` types.
8. **PII Leak**: An anonymous user attempting to list all `therapists`.
9. **Negative Age**: Creating a child with `age: -5`.
10. **Shadow Update**: Updating a child's `points` without being the owner or the child itself.
11. **Type Poisoning**: Sending a string to a field that expects an integer (e.g., `age: "seven"`).
12. **Future Timestamp**: Sending a `createdAt` date in the year 3000.

## 3. Test Runner (Draft)
A `firestore.rules.test.ts` will be implemented to verify these constraints.
