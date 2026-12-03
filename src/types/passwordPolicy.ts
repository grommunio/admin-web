// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

export type PasswordPolicy = {
  pc_minLength: number;
  pc_requireSpecialChars: boolean;
  pc_requireUppercase: boolean;
  pc_requireLowercase: boolean;
  pc_requireNumbers: boolean;
}

export const defaultPasswordPolicy: PasswordPolicy = {
  pc_minLength: 6,
  pc_requireSpecialChars: false,
  pc_requireUppercase: false,
  pc_requireLowercase: false,
  pc_requireNumbers: false,
};
