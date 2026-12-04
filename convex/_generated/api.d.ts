/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as _shared from "../_shared.js";
import type * as actionQueue from "../actionQueue.js";
import type * as analytics from "../analytics.js";
import type * as approvals from "../approvals.js";
import type * as apps from "../apps.js";
import type * as auth from "../auth.js";
import type * as booking from "../booking.js";
import type * as brandKit from "../brandKit.js";
import type * as brief from "../brief.js";
import type * as caseStudies from "../caseStudies.js";
import type * as clients from "../clients.js";
import type * as crons from "../crons.js";
import type * as files from "../files.js";
import type * as fx from "../fx.js";
import type * as ga from "../ga.js";
import type * as heartbeats from "../heartbeats.js";
import type * as http from "../http.js";
import type * as incidents from "../incidents.js";
import type * as integrations from "../integrations.js";
import type * as invoices from "../invoices.js";
import type * as messages from "../messages.js";
import type * as misc from "../misc.js";
import type * as notifications from "../notifications.js";
import type * as payment from "../payment.js";
import type * as pings from "../pings.js";
import type * as pins from "../pins.js";
import type * as projects from "../projects.js";
import type * as projects_impl from "../projects_impl.js";
import type * as publicStatus from "../publicStatus.js";
import type * as reports from "../reports.js";
import type * as reviewLinks from "../reviewLinks.js";
import type * as snapshots from "../snapshots.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  _shared: typeof _shared;
  actionQueue: typeof actionQueue;
  analytics: typeof analytics;
  approvals: typeof approvals;
  apps: typeof apps;
  auth: typeof auth;
  booking: typeof booking;
  brandKit: typeof brandKit;
  brief: typeof brief;
  caseStudies: typeof caseStudies;
  clients: typeof clients;
  crons: typeof crons;
  files: typeof files;
  fx: typeof fx;
  ga: typeof ga;
  heartbeats: typeof heartbeats;
  http: typeof http;
  incidents: typeof incidents;
  integrations: typeof integrations;
  invoices: typeof invoices;
  messages: typeof messages;
  misc: typeof misc;
  notifications: typeof notifications;
  payment: typeof payment;
  pings: typeof pings;
  pins: typeof pins;
  projects: typeof projects;
  projects_impl: typeof projects_impl;
  publicStatus: typeof publicStatus;
  reports: typeof reports;
  reviewLinks: typeof reviewLinks;
  snapshots: typeof snapshots;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
