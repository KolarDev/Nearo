# Current MVP decisions

Nearo uses Email and password only via Better Auth. Authenticated users may discover and view public network maps before joining; membership is requested and then approved or rejected by a network administrator. Location sharing is voluntary: global sharing is the master switch, and network sharing requires approval and a separate opt-in. The MVP uses foreground location updates, polling and visible freshness; stale markers expire after 60 minutes. The mobile map uses react-native-maps and CARTO/OpenStreetMap raster tiles with attribution; Google Maps and Mapbox are possible post-MVP options. Check current CARTO key and usage terms before release. One-to-one messaging and an inbox are part of the MVP; message delivery uses foreground polling. Notifications are client-side demo placeholders only, with no notification backend. AI Smart Discovery and Proximity Radar are UI-only Nearo Pro previews: example matches, scores, distances and alerts are simulated in local session state, with no AI service, backend, geofencing or subscription enforcement. Live AI discovery, persistent proximity watches, private networks, group messaging and realtime sockets are deferred.

NEARO
Product Requirements Document (PRD)
Working name: Nearo
Category: Local Network Media
Tagline: Discover what’s around you.
Status: Product definition
Platform: Mobile-first, with web support

---

1. Product vision
   Nearo is a location-aware network platform that connects people, communities, businesses and physical assets.
   It enables users to discover relevant people, networks, services and opportunities around them, establish connections and coordinate real-world activities.
   Unlike conventional social media, which primarily connects people through content and online interests, Nearo connects people through their physical surroundings, shared interests and real-world needs.
   Core idea: Build networks around the real world, not just around content.
2. The problem
   People are increasingly connected online but remain disconnected from the useful resources, people and communities physically around them.
   Examples:
   ● Finding a nearby mechanic or technician when urgently needed.
   ● Discovering active communities around a particular location.
   ● Finding people with relevant skills nearby.
   ● Getting help from people around a place where something was lost.
   ● Coordinating employees, vehicles and equipment across locations.
   ● Discovering local opportunities without depending on traditional social media.
   Existing platforms solve parts of these problems, but there is no unified network model connecting people, places, assets and organisations through controlled, location-aware relationships.
3. Product objectives
   Nearo should:
4. Make relevant people and networks discoverable based on location.
5. Enable anyone to create and participate in public networks.
6. Support live, voluntary local presence.
7. Allow organisations to manage private networks and physical resources.
8. Enable independent networks to collaborate through controlled connections.
9. Provide a sustainable subscription-based business model.
10. Prioritise useful real-world interactions over content consumption.
11. Core product concepts
    4.1 Users
    Every person joins Nearo with a normal account.
    A user can:
    ● Create and manage a profile.
    ● Specify professions, skills and interests.
    ● Join multiple networks.
    ● Create public networks.
    ● Discover nearby people and networks.
    ● Control their location visibility.
    ● Participate in local activities and requests.
    One user account can belong to multiple networks.
    4.2 Public networks
    Public networks are discoverable communities built around interests, professions, locations, activities or other shared purposes.
    Examples:
    ● Mechanics around a city.
    ● Electricians in a neighbourhood.
    ● A university community.
    ● A local neighbourhood network.
    ● A technology community.
    ● An event or temporary gathering.
    Public network capabilities:
    ● Free creation.
    ● Network discovery.
    ● Public maps can be viewed without membership; joining requires an administrator-approved request.
    ● Member profiles and interaction.
    ● Location-aware presence.
    ● Community requests and activities.
    ● Network discussions and notifications.
    Public networks may be geographically anchored or location-independent.
    4.3 Private networks
    Private networks are controlled environments for organisations and groups that require advanced management.
    Examples:
    ● Companies.
    ● Logistics organisations.
    ● Construction companies.
    ● Institutions.
    ● Private operational teams.
    Capabilities:
    ● Restricted membership.
    ● Member and role management.
    ● Workforce location monitoring.
    ● Asset registration and tracking.
    ● Geofencing and alerts.
    ● Resource assignment.
    ● Operational activities.
    ● Reports and analytics.
    ● Advanced permissions and audit logs.
    Private network creation and advanced operational features require a paid subscription.
    4.4 Network federation
    Networks operate independently by default.
    Two networks can establish an explicitly approved connection and grant each other selected capabilities.
    A connection does not merge networks or transfer ownership of their members, assets or information.
    Example:
    A university connects with a logistics company. The university can request a delivery and view the assigned rider’s delivery status and authorised location without accessing the logistics company’s entire workforce.
    Connections and grants must be revocable and auditable.
12. Location and presence system
    Location is a central platform capability, but sharing must remain under user control.
    Profile-level controls
    Users can configure whether they are discoverable outside their existing networks.
    Possible settings:
    ● Not discoverable by location.
    ● Discoverable to nearby users.
    ● Globally discoverable through location-aware search.
    Network-level controls
    Users independently control location sharing within each network.
    A user can share their location in one network and disable it in another.
    Permission precedence
    ● A platform-level location shutdown overrides all sharing.
    ● Network-level opt-outs prevent sharing with that network.
    ● Global discoverability does not automatically expose precise coordinates.
    ● Precise live location requires explicit permission for the relevant audience or sharing session.
    Presence states
    ● Available nearby.
    ● Online.
    ● Live location sharing.
    ● Recent location.
    ● Unavailable.
    The system must distinguish actual live location from stale or unavailable information.
    Location sharing must be voluntary, visible, revocable and appropriately time-limited. Background location collection must respect operating-system permissions and user settings.
13. Discovery system
    Discovery is one of Nearo’s primary product capabilities.
    Users should be able to discover:
    People
    ● Nearby professionals.
    ● People with relevant skills.
    ● Users who have opted into location-based discovery.
    ● Available service providers.
    Networks
    ● Public networks near a location.
    ● Networks associated with a profession or interest.
    ● Communities around a particular place.
    ● Networks in another location through search.
    Places
    ● Relevant physical locations.
    ● Places associated with networks and activities.
    Activities and requests
    ● Lost-item requests.
    ● Requests for assistance.
    ● Local opportunities.
    ● Community activities.
    ● Available services.
    Discovery should support location, category, distance, availability, verification and relevant profile attributes.
    Network discovery and individual location discovery must use separate permission checks.
14. Core user experiences
    Experience A: Finding a mechanic
15. User opens Nearo.
16. Searches for mechanics.
17. Nearo discovers nearby public mechanic networks and eligible individual mechanics.
18. User filters by distance and availability.
19. User views a mechanic’s profile or joins a relevant network.
20. User contacts the mechanic or creates a service request.
    Experience B: Finding a lost item
21. User identifies where an item was lost.
22. Searches for public networks associated with that location.
23. Joins an existing network or creates a temporary one.
24. Publishes a lost-item request.
25. Relevant participating members receive notifications.
26. Members can respond and coordinate assistance.
    Experience C: Local presence
27. User opens Nearo.
28. Views relevant public networks and people nearby.
29. Sees available members who have opted into local discovery.
30. Joins a network or initiates an interaction.
31. Location visibility remains controlled by each user’s preferences.
    Experience D: Business operations
32. Organisation creates a private network.
33. Adds employees and registers assets.
34. Configures permissions and location policies.
35. Monitors authorised workforce and asset locations.
36. Assigns activities and resources.
37. Uses operational reports and alerts.
38. Subscription model
    Nearo uses a freemium subscription model.
    Free account
    ● Create a personal account.
    ● Create public networks.
    ● Join public networks.
    ● Discover people and networks.
    ● Create a professional profile.
    ● Participate in public networks.
    ● Use voluntary personal location-sharing features.
    ● Create and respond to community requests.
    Premium networks
    ● Create and manage private networks.
    ● Advanced membership and role management.
    ● Workforce location monitoring.
    ● Asset tracking.
    ● Geofencing.
    ● Operational assignments.
    ● Location history and reports.
    ● Advanced permissions and audit logs.
    Additional premium capabilities may include increased network capacity, extended history, analytics and integrations.
    Pricing tiers will be defined after validating customer demand and operating costs.
39. MVP scope
    The initial release should establish the essential network and discovery experience.
    Included
40. Account creation and authentication.
41. User profiles, professions and interests.
42. Location permission management.
43. Public network creation and discovery.
44. Network membership and invitations.
45. Network categories and geographical coverage.
46. Nearby people discovery.
47. Opt-in local presence.
48. Basic network interaction and community requests.
49. Location-aware search.
50. Basic notifications.
51. Private network creation and subscription foundation.
52. Basic organisation and member management.
    Initial private-network capabilities
    ● Private membership.
    ● Roles and permissions.
    ● Member location visibility.
    ● Basic asset registration.
    ● Subscription enforcement.
    Not included initially
    ● External network federation.
    ● Dedicated GPS tracking hardware.
    ● Advanced fleet telematics.
    ● AI-powered discovery.
    ● Complex enterprise integrations.
    ● Public global social feed.
    ● Unrestricted background location tracking.
    ● Advanced business analytics.
53. Technical architecture
    The platform will use a modular monolith initially.
    Mobile: React Native
    Web: Next.js
    Backend: NestJS / TypeScript
    Database: PostgreSQL
    Geospatial: PostGIS
    Live location cache: Redis
    Background jobs: BullMQ
    Realtime: foreground polling; WebSockets deferred
    Notifications: FCM / APNs
    Maps: react-native-maps with CARTO/OpenStreetMap tiles; Mapbox or Google Maps are post-MVP options
    Core backend modules
    ● Identity and authentication.
    ● User profiles.
    ● Networks.
    ● Membership and permissions.
    ● People and assets.
    ● Location ingestion and sharing.
    ● Discovery.
    ● Network federation.
    ● Activities and requests.
    ● Geofencing.
    ● Notifications.
    ● Subscriptions and billing.
    ● Audit and security.
    Architectural principles
    ● Independent networks by default.
    ● Explicitly controlled network connections.
    ● One user identity across networks.
    ● Many-to-many membership.
    ● Independent resource ownership and assignment.
    ● Granular location permissions.
    ● Geospatial indexing for discovery.
    ● No unauthorised location broadcasting.
    ● API-ready architecture for future integrations.
54. Security and privacy requirements
    Location data is sensitive and must be protected by design.
    ● Users control their location-sharing preferences.
    ● Precise location is never publicly exposed by default.
    ● Network membership does not automatically grant location access.
    ● Location permissions are checked on every relevant request.
    ● Location access and administrative actions are auditable.
    ● Users can pause or revoke sharing.
    ● Location retention must be configurable.
    ● Business location monitoring must be transparent to monitored users.
    ● Private network data must remain isolated from unrelated networks.
    ● Public discovery must not expose private membership or asset information.
55. Success metrics
    Nearo should measure real-world value, not simply time spent in the application.
    Primary metrics:
    ● Weekly active users.
    ● Active public networks.
    ● Active network members.
    ● Nearby discovery-to-connection conversion.
    ● Successful service and assistance requests.
    ● Active location-sharing participants.
    ● Percentage of networks with recurring activity.
    ● Paid private networks.
    ● Premium subscriber retention.
    The most important early metric is the number of meaningful real-world connections and requests successfully fulfilled.
56. Product philosophy
    Nearo is not intended to become another conventional social media platform.
    It should not optimise primarily for endless scrolling, vanity metrics or attention.
    Its purpose is to make the physical world more discoverable and connected.
    People should open Nearo because they want to find someone, get help, discover a community, locate a resource or coordinate something happening around them.
    Nearo — Discover what’s around you.


## Phase 4: plans, payments, and roadmap

Nearo's PHEARTS + XB positioning combines Social Services (S), Payments (P, Interswitch IPG), and AI previews. Nearo Free supports core maps, networks and messaging and allows one created public network. Nearo Pro costs NGN 2,500 per 30 days and allows five created networks and access to AI Smart Discovery and Proximity Radar previews. Nearo Plus costs NGN 6,500 per 30 days and allows 25 created networks, the same previews and a Plus subscriber badge. The badge represents a paid subscription, not verified identity, professional qualification or business credentials. Other higher usage allowances are a future product decision, not enforced today.

Interswitch Web Checkout uses minor units (kobo); subscription value is activated only after the server checks the transaction reference, response and amount directly with Interswitch. Signed notifications are reverified and processing is idempotent. The local mock is a simulation, not a payment. Purchases cover 30 days and do not auto-renew. AI discovery and proximity radar remain local UI simulations: no AI inference, geofencing or actual alerts are implemented.

**Future / post-hackathon only:** real-time map interpretation and live AI chat guiding users to their destination. Neither is in the current build.


## Phase 5 mobile design direction

The mobile experience uses a warm Nigerian-first visual language: emerald and mint for Nearo and live presence, amber/gold reserved for Plus subscriber styling, coral for urgent local activity, and warm alabaster surfaces with charcoal typography. Plus Jakarta Sans is the display and interface family. The map remains the primary guest-first screen with floating location and search controls, categorized local discovery, custom people and network markers, and a peekable activity surface. Haptics and subtle entrance/presence motion provide tactile feedback without changing guest privacy or account requirements.
