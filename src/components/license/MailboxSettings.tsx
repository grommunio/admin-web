// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { useEffect, useState } from 'react';
import { makeStyles } from 'tss-react/mui';
import {
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Paper,
  TextField,
  Theme,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ChangeEvent } from '@/types/common';
import { defaultPasswordPolicy, PasswordPolicy } from '@/types/passwordPolicy';
import { useAppDispatch } from '../../store';
import {
  fetchOrgPasswordPolicy,
  fetchPasswordPolicy,
  removeOrgPasswordPolicy,
  removePasswordPolicy,
  updateOrgPasswordPolicy,
  updatePasswordPolicy,
} from '../../actions/passwordPolicy';


const useStyles = makeStyles()((theme: Theme) => ({
  paper: {
    margin: theme.spacing(2),
    padding: theme.spacing(2),
  },
  section: {
    marginTop: theme.spacing(2),
  },
  input: {
    width: 300,
    marginBottom: theme.spacing(2),
  },
  buttons: {
    marginTop: theme.spacing(2),
    display: 'flex',
    gap: theme.spacing(1),
  },
}));


type MailboxSettingsProps = {
  setSnackbar: (msg: string) => void;
  /** If set, edits the overriding policy of this organization instead of the global policy */
  orgID?: number;
}


const MailboxSettings = (props: MailboxSettingsProps) => {
  const { setSnackbar, orgID } = props;
  const { classes } = useStyles();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [policy, setPolicy] = useState<PasswordPolicy>(defaultPasswordPolicy);
  // Only relevant for organizations: whether an org specific policy exists
  const [hasOverride, setHasOverride] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPolicy();
  }, [orgID]);

  const loadPolicy = async () => {
    setLoading(true);
    try {
      const resp = await dispatch(orgID ? fetchOrgPasswordPolicy(orgID) : fetchPasswordPolicy());
      const data: Partial<PasswordPolicy> = resp?.data || {};
      // Org endpoint returns an empty object if the global policy applies
      setHasOverride(Object.keys(data).length > 0);
      setPolicy({ ...defaultPasswordPolicy, ...data });
    } catch (err) {
      setSnackbar(err as string);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await dispatch(orgID ? updateOrgPasswordPolicy(orgID, policy) : updatePasswordPolicy(policy));
      if (orgID) setHasOverride(true);
      setSnackbar("Success!");
    } catch (err) {
      setSnackbar(err as string);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      await dispatch(orgID ? removeOrgPasswordPolicy(orgID) : removePasswordPolicy());
      setSnackbar("Success!");
      await loadPolicy();
    } catch (err) {
      setSnackbar(err as string);
      setLoading(false);
    }
  };

  const handleNumberInput = (field: keyof PasswordPolicy) => (e: ChangeEvent) => {
    const value = parseInt(e.target.value, 10);
    setPolicy({ ...policy, [field]: isNaN(value) ? 0 : value });
  };

  const handleCheckbox = (field: keyof PasswordPolicy) => (e: ChangeEvent) => {
    setPolicy({ ...policy, [field]: e.target.checked });
  };

  return (
    <Paper className={classes.paper}>
      <Typography variant="h6">{t("Password complexity")}</Typography>
      <Typography variant="caption" color={orgID && !hasOverride ? "info" : "textSecondary"}>
        {orgID
          ? hasOverride
            ? t("Overrides the global password policy for mailboxes of this organization")
            : t("The global password policy currently applies to this organization. Saving creates an override.")
          : t("Password policy for mailboxes not managed by LDAP/AD")}
      </Typography>

      <div className={classes.section}>
        <TextField
          className={classes.input}
          label={t("Minimum password length")}
          value={policy.pc_minLength || ""}
          onChange={handleNumberInput("pc_minLength")}
          slotProps={{ htmlInput: { min: 1 } }}
        />
        <FormGroup>
          <FormControlLabel
            control={<Checkbox checked={policy.pc_requireSpecialChars} onChange={handleCheckbox("pc_requireSpecialChars")} />}
            label={t("Require special characters")}
          />
          <FormControlLabel
            control={<Checkbox checked={policy.pc_requireUppercase} onChange={handleCheckbox("pc_requireUppercase")} />}
            label={t("Require uppercase letters")}
          />
          <FormControlLabel
            control={<Checkbox checked={policy.pc_requireLowercase} onChange={handleCheckbox("pc_requireLowercase")} />}
            label={t("Require lowercase letters")}
          />
          <FormControlLabel
            control={<Checkbox checked={policy.pc_requireNumbers} onChange={handleCheckbox("pc_requireNumbers")} />}
            label={t("Require numbers")}
          />
        </FormGroup>
      </div>

      <div className={classes.buttons}>
        <Button variant="contained" color="primary" onClick={handleSave} disabled={loading}>
          {t("Save")}
        </Button>
        <Button onClick={loadPolicy} disabled={loading}>
          {t("Undo changes")}
        </Button>
        <Button color="error" onClick={handleDelete} disabled={loading || (!!orgID && !hasOverride)}>
          {orgID ? t("Use global policy") : t("Restore defaults")}
        </Button>
      </div>
    </Paper>
  );
}


export default MailboxSettings;
