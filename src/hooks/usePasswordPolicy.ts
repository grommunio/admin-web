// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { useEffect, useState } from 'react';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '../store';
import { fetchEffectiveOrgPasswordPolicy } from '../actions/passwordPolicy';
import { defaultPasswordPolicy, PasswordPolicy } from '@/types/passwordPolicy';


/**
 * Returns the human readable rules of `policy` that `password` violates (empty if valid)
 */
export function getPasswordPolicyViolations(
  password: string,
  policy: PasswordPolicy,
  t: TFunction,
): string[] {
  const violations: string[] = [];
  if (password.length < policy.pc_minLength) {
    violations.push(t("Password must be at least {{count}} characters long", { count: policy.pc_minLength }));
  }
  if (policy.pc_requireUppercase && !/\p{Lu}/u.test(password)) {
    violations.push(t("Password must contain an uppercase letter"));
  }
  if (policy.pc_requireLowercase && !/\p{Ll}/u.test(password)) {
    violations.push(t("Password must contain a lowercase letter"));
  }
  if (policy.pc_requireNumbers && !/\d/.test(password)) {
    violations.push(t("Password must contain a number"));
  }
  if (policy.pc_requireSpecialChars && !/[^\p{L}\p{N}]/u.test(password)) {
    violations.push(t("Password must contain a special character"));
  }
  return violations;
}


/**
 * Fetches the effective password policy of an organization
 * and validates `password` against it.
 * Falls back to the built-in defaults if no org is given or the policy can't be fetched.
 */
export function usePasswordPolicy(password: string, orgID?: number | null) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [policy, setPolicy] = useState<PasswordPolicy>(defaultPasswordPolicy);

  useEffect(() => {
    if (orgID == null) {
      setPolicy(defaultPasswordPolicy);
      return;
    }
    console.log("Fetching");
    dispatch(fetchEffectiveOrgPasswordPolicy(orgID))
      .then(resp => setPolicy({ ...defaultPasswordPolicy, ...(resp?.data || {}) }))
      .catch(() => setPolicy(defaultPasswordPolicy));
  }, [orgID]);

  const violations = password ? getPasswordPolicyViolations(password, policy, t) : [];
  return {
    policy,
    violations,
    // Empty passwords are invalid, but should not show an error
    valid: !!password && violations.length === 0,
  };
}
