// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { passwordPolicy, setPasswordPolicy, deletePasswordPolicy,
  orgPasswordPolicy, setOrgPasswordPolicy, deleteOrgPasswordPolicy, effectiveOrgPasswordPolicy } from '../api';
import { defaultDetailsHandler, defaultPatchHandler } from './handlers';
import { PasswordPolicy } from '@/types/passwordPolicy';


/* Global */

export function fetchPasswordPolicy() {
  return defaultDetailsHandler(passwordPolicy);
}

export function updatePasswordPolicy(policy: PasswordPolicy) {
  return defaultPatchHandler(setPasswordPolicy, policy);
}

export function removePasswordPolicy() {
  return defaultDetailsHandler(deletePasswordPolicy)
}

/* Organization */

export function fetchOrgPasswordPolicy(orgID: number) {
  return defaultDetailsHandler(orgPasswordPolicy, orgID);
}

export function updateOrgPasswordPolicy(orgID: number, policy: PasswordPolicy) {
  return defaultPatchHandler(setOrgPasswordPolicy, orgID, policy);
}

export function removeOrgPasswordPolicy(orgID: number) {
  return defaultDetailsHandler(deleteOrgPasswordPolicy, orgID);
}

/** Org override if set, global policy otherwise */
export function fetchEffectiveOrgPasswordPolicy(orgID: number) {
  return defaultDetailsHandler(effectiveOrgPasswordPolicy, orgID);
}
