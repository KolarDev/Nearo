# Phase 2 decisions (authoritative MVP scope)

Better Auth email and password is the only sign-in method. Guests can open the mobile map and browse public networks before signing in; protected actions prompt for an account. Authenticated users can view public network maps without joining. Membership requires a request and administrator approval (PENDING, APPROVED, REJECTED); only approved members may opt in to network location sharing. Global location sharing is the master switch. Global radar also requires global discoverability. Location is collected in the foreground and refreshed with polling; markers older than 60 minutes are not displayed and show their age. One-to-one messaging and an inbox are part of the MVP, using foreground polling. Notifications are local UI placeholders without a notification backend. AI Smart Discovery and Proximity Radar are UI-only Nearo Pro previews using local mock state, with no AI service, backend endpoints, real geofencing, background monitoring or subscription enforcement. Live AI discovery, persistent radar, WebSockets, private networks and group chat are deferred.

The mobile map uses react-native-maps with CARTO Voyager/OpenStreetMap raster tiles and visible attribution; Google Maps or Mapbox are post-MVP provider options. CARTO currently documents API-key and attribution requirements and may watermark keyless tiles. Native provider requirements also apply, particularly for standalone Android builds. Confirm licensing, usage limits and platform setup before public release.

NEARO — TECHNICAL PRODUCT REQUIREMENTS DOCUMENT
Product: Nearo
Tagline: Discover what’s around you.
Product Category: Network Media
Hackathon Category: SocialTech
Niche: Local Discovery and Services
Delivery Target: 24-hour functional MVP

---

1. Product Vision
   Nearo is a map-first network media platform that connects people through location-aware networks.
   Users discover people around them, explore public networks, join communities and reach out to individuals who can help with their needs.
   The map is the primary interface. Networks provide context and filtering, allowing users to narrow discovery to specific groups, professions, interests or communities.
   Nearo is not a conventional social media platform. It is built around discovering people and establishing useful real-world connections.
2. Problem Statement
   People often need to find someone nearby who can provide a particular service, assistance or opportunity. However, existing platforms organise discovery around content feeds, followers, groups or business listings rather than the actual people and networks around a user’s location.
   Finding a relevant person can require searching multiple platforms or relying on personal referrals.
   Nearo addresses this by providing a location-aware network media platform where users can discover nearby people and filter discovery through purpose-driven public networks.
   The MVP includes a simulated AI discovery preview; real intelligent local discovery is future work.
3. Proposed Solution
   Nearo provides a live, interactive map showing people who have explicitly opted into location sharing.
   Users can:
   ● See nearby people sharing their location.
   ● Open profiles directly from map markers.
   ● Discover nearby public networks.
   ● Filter the map by joining or selecting a network.
   ● See only participating members who have enabled location sharing within that network.
   ● Contact people through permitted communication channels.
   ● Create and join public networks.
   A local AI preview demonstrates natural-language discovery using fictional examples; it does not identify real nearby people.
   The map and network model remain the foundation of the product.

---

4. Core UI and Navigation
   The application should be mobile-first and map-first.
   4.1 Authentication
   Users can:
   ● Register and sign in with email and password through Better Auth.
   ● Email and password authentication are not enabled.
   ● Sign out.
   ● Maintain an authenticated session.
   Use Better Auth. Do not build custom authentication logic.
   4.2 Home — Global Map
   This is the primary application screen.
   The map should occupy almost the entire available screen.
   Map behaviour:
   ● Request foreground location permission.
   ● Centre the map around the user’s current location.
   ● Display nearby users who have enabled global location sharing.
   ● Display profile pictures or generated avatars as map markers.
   ● Support map movement, zooming and marker selection.
   ● Update visible people as the map viewport changes.
   Floating UI elements:
   ● Search bar.
   ● Current location button.
   ● Nearby networks discovery entry.
   ● Profile/account entry.
   ● Optional network filter indicator when a network is active.
   Selecting a person marker opens a profile preview.
   4.3 Person Profile Preview
   When a user selects a map marker, display a bottom sheet or profile panel.
   Show:
   ● Profile picture/avatar.
   ● Full name.
   ● Short bio.
   ● Profession or interests.
   ● Approximate distance, where appropriate.
   ● Available contact actions.
   Contact actions must respect the person’s permissions.
   Possible actions:
   ● Message: Available only when direct messages are permitted.
   ● Call: Available only when calls are permitted and a contact method has been provided.
   Do not expose phone numbers or exact coordinates to users who have not been granted access.
   4.4 Nearby Public Networks
   Users can discover public networks around their location.
   Display:
   ● Network name.
   ● Description.
   ● Category.
   ● Member count.
   ● Approximate distance or geographic coverage, where available.
   ● Join action.
   Provide search by network name, description, profession or category.
   Examples:
   ● Mechanics Network.
   ● Developers Network.
   ● University Community.
   ● Local Business Network.
   ● Neighbourhood Network.
   Networks are a discovery and filtering mechanism, not merely chat groups.
   4.5 Network Map
   Selecting a network activates its map context.
   The map should now display only:
   ● Members of the selected network.
   ● Members who have explicitly enabled location sharing within that network.
   ● Their permitted location information.
   The map should no longer display unrelated global users.
   Display the active network name and provide a clear way to return to global discovery.
   Users can select members and open their profiles using the same profile interaction as the global map.
   Example:
   A user enters the Mechanics Network.
   The map displays only mechanics who belong to that network and have enabled location sharing there. The user can identify nearby members and contact the most relevant person.
   Network membership alone must never grant location access.
   4.6 User Profile and Settings
   Users can update:
   ● Profile picture/avatar.
   ● Full name.
   ● Bio/description.
   ● Profession.
   ● Interests.
   Location settings:
   ● Enable or disable global location sharing.
   ● Enable or disable location sharing in individual networks.
   ● Stop sharing location at any time.
   Communication settings:
   ● Allow or disable direct messages.
   ● Allow or disable calls.
   Default privacy settings should be restrictive. Users must explicitly enable public discovery and location sharing.
   4.7 Create Public Network
   Users can create public networks by providing:
   ● Network name.
   ● Description.
   ● Category.
   ● Optional geographic coverage or location.
   For this MVP, network creation is public only.
   After creation:
   ● The creator becomes an approved network administrator.
   ● Invitation links are a future capability.
   ● The network becomes discoverable publicly.
   ● Any authenticated user can view the public network map without joining; membership requires a request approved by an administrator.
   Private network creation is outside this MVP.
   4.8 Network Membership
   Users can:
   ● Discover public networks.
   ● View network details.
   ● Request membership in public networks; an administrator approves or rejects each request.
   ● Leave networks.
   ● Invitation links are deferred.
   Network membership must be represented independently of global user identity.

---

5. Nearo Pro preview features
   AI Smart Discovery is a UI-only demonstration: sample prompts show simulated match cards, scores, explanations, distances and example map pins. Results are not real people or live search results.
   Proximity Radar is a UI-only demonstration: example rules can be created, toggled and deleted in local session state. A presenter can simulate an in-app alert and local notification item. No rule monitors location, persists across sessions, or invokes geofencing, an LLM, or a backend service.
   Both are positioned for the future Nearo Pro subscription roadmap. Real AI interpretation, backend-authorized matching, location-based alerts, subscription billing and enforcement are future work; privacy rules must be enforced in those implementations.

---

6. Functional Data Model
   Implement the minimum relational model required for this MVP.
   User
   ● id
   ● name
   ● email
   ● image
   ● bio
   ● profession
   ● interests
   ● createdAt
   ● updatedAt
   Authentication credentials and sessions are managed by Better Auth.
   UserPreference
   ● userId
   ● discoverableGlobally
   ● shareLocationGlobally
   ● allowDirectMessages
   ● allowCalls
   ● phoneNumber (optional)
   Network
   ● id
   ● name
   ● description
   ● category
   ● ownerId
   ● invitation links deferred
   ● isPublic
   ● createdAt
   ● updatedAt
   NetworkMembership
   ● id
   ● networkId
   ● userId
   ● role
   ● status, createdAt and updatedAt
   Enforce uniqueness on networkId and userId.
   NetworkLocationPreference
   ● id
   ● networkId
   ● userId
   ● shareLocation
   This controls location visibility independently for each network.
   LocationUpdate
   ● id
   ● userId
   ● latitude
   ● longitude
   ● accuracy
   ● recordedAt
   Use PostgreSQL with PostGIS for geospatial queries.
   Conversation

- id, participantOneId, participantTwoId, createdAt, updatedAt
- Canonically ordered participant IDs; one conversation per pair.
  Message
- id, conversationId, senderId, content, createdAt, readAt
  Direct messaging and the inbox are part of the MVP; only participants may read a conversation, and sending requires the recipient to permit direct messages.
  Important: A user’s identity is global. Do not create separate user records for each network.

---

7. Location and Privacy Rules
   These rules are mandatory.
1. Users are not automatically visible because they registered.
1. Global discoverability and global live-location sharing are explicit user preferences.
1. Network membership does not automatically enable location sharing.
1. Each network has an independent location-sharing preference for each member.
1. Global location sharing being disabled must override all other location-sharing settings.
1. Users can stop location sharing at any time.
1. Exact coordinates must only be returned to authorised viewers.
1. Do not expose phone numbers unless the user has permitted calls and the viewer is authorised.
1. Do not return users outside the selected network when network filtering is active.
1. Never use stale location updates as if they represent live positions.
   For the hackathon MVP, location updates can be submitted while the application is active. Full background tracking is not required.
   Show a last-updated indicator where location freshness matters.

---

8. Backend Architecture
   Use NestJS as a modular monolith.
   Suggested modules:
   ● AuthModule
   ● UsersModule
   ● ProfilesModule
   ● NetworksModule
   ● MembershipsModule
   ● LocationsModule
   ● DiscoveryModule
   ● MessagingModule
   ● AiDiscoveryModule
   Use REST APIs under /api/v1.
   Essential API Endpoints
   Profiles
   ● GET /users/me
   ● PATCH /users/me
   ● GET /users/:id
   User Preferences
   ● GET /users/me/preferences
   ● PATCH /users/me/preferences
   Networks
   ● POST /networks
   ● GET /networks
   ● GET /networks/:id
   ● POST /networks/:id/join
   ● POST /networks/:id/leave
   ● GET /networks/:id/members
   ● GET /networks/:id/invite
   Location
   ● POST /locations
   ● GET /locations/nearby
   ● GET /networks/:id/locations
   Discovery
   ● GET /discovery/nearby
   ● GET /discovery/networks
   ● POST /discovery/ai
   Messaging
   ● POST /conversations
   ● GET /conversations
   ● GET /conversations/:id/messages
   ● POST /conversations/:id/messages
   Every endpoint returning people or locations must enforce the privacy and membership rules.
   For nearby discovery, use PostGIS spatial queries with a configurable search radius and pagination.
   Do not return all platform users to the client.

---

9. Realtime Behaviour
   The map should feel live, but the MVP must remain achievable.
   Implement location updates through authenticated API requests.
   Use foreground polling and explicit freshness indicators for the MVP; WebSockets are deferred.
   Only broadcast a location update to viewers who are authorised to see that user’s location.
   If realtime implementation threatens delivery, use periodic refresh with a clear freshness indicator rather than delaying the core product.

---

10. Technical Stack
    Mobile
    ● Expo
    ● React Native
    ● TypeScript
    ● Expo Router
    ● react-native-maps
    Web
    ● Next.js App Router
    ● TypeScript
    ● Tailwind CSS
    ● Web map parity deferred
    Backend
    ● NestJS
    ● TypeScript
    ● REST API
    ● Swagger/OpenAPI
    Database
    ● PostgreSQL
    ● PostGIS
    ● Prisma ORM
    Authentication
    ● Better Auth
    ● Email and password only; guest-first map browsing
    Realtime
    ● Foreground polling; WebSockets deferred
    AI
    ● LLM-backed natural-language query interpretation.
    ● Backend-controlled geospatial retrieval.
    ● Context-aware candidate ranking.
    Infrastructure
    ● pnpm workspaces.
    ● Turborepo.
    ● Docker-compatible configuration.
    ● Environment-based secrets and API keys.

---

11. 24-Hour Implementation Priorities
    P0 — Must Work
1. Authentication with Better Auth.
1. User profile creation and editing.
1. Global location visibility preferences.
1. react-native-maps with Carto/OpenStreetMap raster tiles.
1. Current location detection.
1. Profile-picture map markers.
1. Nearby people discovery.
1. Person profile preview and contact permissions.
1. Public network creation.
1. Network discovery and joining.
1. Network-specific map filtering.
1. Network-specific location-sharing preferences.
   P1 — Complete If Time Permits
1. AI natural-language discovery.
1. Context-aware candidate ranking.
1. One-to-one direct messaging and inbox (core MVP).
1. Network invitation links.
1. Realtime location updates.
   Explicitly Out of Scope
   ● Private networks.
   ● Paid subscriptions.
   ● Enterprise workforce management.
   ● External network federation.
   ● Advanced geofencing.
   ● Asset tracking.
   ● Background location tracking.
   ● Voice/video calling infrastructure.
   ● Public content feeds.
   ● Followers, likes and conventional social-media timelines.
   ● Advanced analytics.

---

12. Suggested Implementation Order
    Phase 1 — Foundation
    ● Review the existing monorepo.
    ● Configure database and PostGIS.
    ● Integrate Better Auth.
    ● Implement user profile and preferences.
    Phase 2 — Map and Location
    ● Integrate react-native-maps with Carto/OpenStreetMap raster tiles.
    ● Request foreground location permission.
    ● Implement location updates.
    ● Implement nearby user discovery.
    ● Build custom avatar markers and profile previews.
    Phase 3 — Networks
    ● Create public networks.
    ● Discover and join networks.
    ● Add network-specific location-sharing settings.
    ● Implement network-filtered map queries.
    Phase 4 — AI and Communication
    ● Implement natural-language discovery.
    ● Rank matching people using location and profile context.
    ● Implement one-to-one messaging and inbox with foreground polling.
    ● Add permitted call actions.
    Phase 5 — Demo Readiness
    ● Test the global map.
    ● Test network-filtered discovery.
    ● Test privacy and location permissions.
    ● Test account creation and login.
    ● Test on multiple user accounts and devices.
    ● Prepare realistic demonstration users and locations.

---

13. Acceptance Criteria
    The MVP is successful when the following demonstration works:
1. User A registers and creates a profile.
1. User A enables global location sharing.
1. User B registers on another device and enables global location sharing.
1. Both users can discover one another on the global map.
1. User B selects User A’s marker and sees their profile.
1. User B sees only the communication actions User A permits.
1. User A creates a public Mechanics Network.
1. User B discovers and joins the network.
1. User A enables location sharing within the Mechanics Network.
1. The network map displays only authorised, location-sharing members.
1. Leaving the network removes the user from that network’s map.
1. Disabling location sharing removes the user’s live location from discovery.
1. The AI preview displays clearly labeled simulated examples; live AI discovery is future work.

---

14. Final Product Principle
    Nearo is a map-first network media platform.
    The global map helps people discover who is around them.
    Networks help people filter discovery and find the right category of people faster.
    The AI preview illustrates how future discovery could help people describe what they need.
    Everything must reinforce this central experience.

## Phase 4 implementation and operational boundaries

PHEARTS + XB positioning: Social Services (S), Payments (P, Interswitch IPG), and AI. Free / Pro / Plus permit 1 / 5 / 25 owned public networks respectively. Pro and Plus expose the existing simulated AI and radar previews. Plus displays a subscriber badge; it is not identity or professional verification. Pro is NGN 2,500 and Plus NGN 6,500 per 30 days by default; server configuration controls kobo amounts. Other usage limits are not implemented.

The authenticated API creates a pending payment with a random reference and server-determined amount. A time-limited server checkout page submits an Interswitch Web Checkout POST form. Client redirects never grant access: the server requeries Interswitch and checks successful response, reference and amount before an atomic, idempotent 30-day activation. Authenticated owners may retry verification; signed webhooks use HMAC-SHA512 of the raw body and also requery the provider. Provider outages and pending responses do not activate a plan. Simulated and provider sandbox transactions are marked as test and cannot grant production entitlements. Late lower-tier payments against active Plus require manual reconciliation. No auto-renewal, refund processing, or automatic reconciliation worker is implemented.

AI Smart Discovery and Proximity Radar remain local UI simulations without LLM calls, geofencing, or delivered background alerts. Real-time map interpretation and live AI chat guiding users to their destination are **future post-hackathon roadmap items only**, not part of the current build.
