This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Account and policy rollout

- Firebase Authentication sends password reset emails using its hosted action page. Keep the StoryPal origin in Firebase Authentication's authorized domains and enable email enumeration protection.
- Check the effective dates in `app/lib/accountPolicy.js` before publishing. Change `requiredAgreementVersion` for a material update and update the shared summary at the same time.
- The account API reads the Firebase ID token from the Authorization bearer header. `GET /api/account` returns `{ agreed, deleting }`. `POST /api/account` accepts `{ version }` and returns 204 after saving the current agreement. `DELETE /api/account` takes an empty body and returns 204 after removing user data and the Firebase Auth account. Deletion requires password reauthentication within five minutes.
- The existing Firebase Admin credentials need permission to read and delete Auth users and to read, write, and recursively delete Firestore documents.
- Before enabling account deletion, add the following condition to **each existing client write rule** covering `users/{uid}` and its descendants. Merge it into the existing allow conditions, since overlapping Firestore allows are evaluated with OR. Keep `accountDeletions/{uid}` inaccessible to clients. This lock stays in place during cleanup and through the lifetime of previously issued tokens.

  ```text
  !exists(/databases/$(database)/documents/accountDeletions/$(uid))
  ```

- On the client rules for the root document `users/{uid}`, prevent clients from creating or changing the server-owned `policyAgreement` field and from deleting that root document. Apply the restriction to every matching allow rule. For create, use `!request.resource.data.keys().hasAny(['policyAgreement'])`. For update, use `!request.resource.data.diff(resource.data).affectedKeys().hasAny(['policyAgreement'])`. On private user data and stories, require the current agreement wherever access needs to be enforced by Firestore rules.
- Configure a Firestore TTL policy for the `expiresAt` field on the `accountDeletions` collection group. The expiry is set after Auth deletion succeeds. If cleanup fails, the marker stays in place and the user can retry from Settings.
- Confirm the production host redirects HTTP to HTTPS and preserves the Next.js security headers. Try signing in, receiving a reset email, printing a story, and deleting and re-registering the same staging email before release.
