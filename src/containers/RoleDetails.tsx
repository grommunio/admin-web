// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { useContext, useEffect, useState } from 'react';
import { makeStyles } from 'tss-react/mui';
import { useTranslation } from 'react-i18next';
import {
  Typography,
  Paper,
  Grid,
  TextField,
  FormControl,
  Button,
  MenuItem,
  IconButton,
  Theme,
  Tooltip,
  FormControlLabel,
  Checkbox,
} from '@mui/material';
import { fetchAllUsers } from '../actions/users';
import Add from '@mui/icons-material/AddCircle';
import Delete from '@mui/icons-material/Delete';
import { fetchPermissionsData, editRoleData, fetchRoleData } from '../actions/roles';
import { getStringAfterLastSlash } from '../utils';
import { fetchDomainData } from '../actions/domains';
import { fetchOrgsData } from '../actions/orgs';
import { ORG_ADMIN, SYSTEM_ADMIN_WRITE } from '../constants';
import { CapabilityContext } from '../CapabilityContext';
import ViewWrapper from '../components/ViewWrapper';
import MagnitudeAutocomplete from '../components/MagnitudeAutocomplete';
import { useNavigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '../store';
import { Permission, RolePermission, UpdateRole } from '@/types/roles';
import { ChangeEvent } from '@/types/common';
import { User, USER_STATUS } from '../types/users';
import { Org } from '@/types/orgs';
import { BaseDomain, Domain } from '@/types/domains';


const useStyles = makeStyles()((theme: Theme) => ({
  paper: {
    margin: theme.spacing(3, 2, 3, 2),
    padding: theme.spacing(2, 2, 2, 2),
    borderRadius: 6,
  },
  form: {
    width: '100%',
    marginTop: theme.spacing(4),
  },
  input: {
    marginBottom: theme.spacing(3),
  },
  select: {
    minWidth: 60,
  },
  rowTextfield: {
    margin: theme.spacing(0, 1, 0, 1),
  },
  row: {
    marginLeft: 8,
    display: 'flex',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  addButton: {
    marginTop: 8,
  },
}));


interface RoleState {
  role: {
    ID: number;
    name: string;
    description: string;
    users: User[];
    permissions: {
      ID?: string | number;
      permission: Permission | "";
      params: null | {
        domain: Domain | Org;
        publicFolders: boolean;
      } | null; // The API is a catastrophy.
    }[];
  };
  snackbar: string;
  loading: boolean;
  unsaved: boolean;
}

const RoleDetails = () => {
  const { classes } = useStyles();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { Users } = useAppSelector(state => state.users);
  const { Permissions } = useAppSelector(state => state.roles);
  const { Domains } = useAppSelector(state => state.domains);
  const { Orgs } = useAppSelector(state => state.orgs);
  const [state, setState] = useState<RoleState>({
    role: {
      ID: 0,
      name: "",
      description: "",
      users: [],
      permissions: [],
    },
    snackbar: '',
    loading: true,
    unsaved: false,
  });
  const context = useContext(CapabilityContext);
  const navigate = useNavigate();

  const edit = async (role: UpdateRole) => await dispatch(editRoleData(role));
  const fetchUser = async () => await dispatch(fetchAllUsers({ sort: 'username,asc', limit: 1000000, status: [USER_STATUS.NORMAL, USER_STATUS.ADMIN] }));
  const fetchDomains = async () => await dispatch(fetchDomainData({ limit: 1000000, level: 0, sort: 'domainname,asc'}));
  const fetchPermissions = async () => await dispatch(fetchPermissionsData());
  const fetchOrgs = async () => await dispatch(fetchOrgsData({ sort: 'name,asc', limit: 1000000, level: 0 }));
  const fetch = async (id: number) => await dispatch(fetchRoleData(id));

  useEffect(() => {
    const inner = async () => {
      await fetchOrgs().catch(msg => setState({ ...state, snackbar: msg || 'Unknown error' }));
      await fetchPermissions().catch(err => setState({ ...state, snackbar: err }));
      await fetchUser().catch(err => setState({ ...state, snackbar: err }));
      await fetchDomains().catch(err => setState({ ...state, snackbar: err }));
    };

    inner();
  }, []);

  useEffect(() => {
    // Role depends on domains and orgs
    (async () => {
      const role = await fetch(parseInt(getStringAfterLastSlash()));
      role.permissions = role.permissions.map((permission: RolePermission) => ({
        ...permission,
        params: typeof permission.params === "string" ? null : {
          domain: permission.params.ID === "*" ? 
            { ID: -1, domainname: 'All', displayname: '', name: "All" } :
            (permission.permission === "OrgAdmin" ? Orgs : Domains)
              .find((d: Org | BaseDomain) => permission.params !== "" && d.ID === permission.params.ID),
          publicFolders: permission.params.publicFolders,
        },
      }))
      setState({ ...state, role, loading: false });
    })();
  }, [Orgs, Domains])

  const handleRoleInput = (field: string) => (event: ChangeEvent) => {
    setState({
      ...state, 
      role: {
        ...state.role,
        [field]: event.target.value,
      },
      unsaved: true,
    });
  }

  const handleAutocomplete = (field: string) => (_: unknown, newVal: User) => {
    setState({
      ...state, 
      role: {
        ...state.role,
        [field]: newVal,
      },
      unsaved: true,
    });
  }

  const handleEdit = () => {
    const { role } = state;
    edit({
      ...role,
      users: role.users.map(user => user.ID),
      permissions: permissions.map(permission => {
        const params = permission.params;
        return {
          permission: permission.permission as Permission,
          params: params ? {
            ID: (params.domain.ID === -1 ? "*" : params.domain.ID),
            publicFolders: params.publicFolders,
          } : "",
        };
      }),
    })
      .then(() => setState({ ...state, snackbar: 'Success!' }))
      .catch(message => setState({ ...state, snackbar: message || 'Unknown error' }));
  }

  const handleSelectPermission = (idx: number) => (event: ChangeEvent) => {
    const copy = [...state.role.permissions];
    const input = event.target.value as Permission;
    copy[idx].permission = input;
    if(input.includes('SystemAdmin') || input === "DomainPurge" || input === "ResetPasswd") {
      copy[idx].params = null;
    }
    setState({
      ...state, 
      role: {
        ...state.role,
        permissions: copy,
      },
    });
  }

  // Fix typing
  const handleSetDomain = (idx: number) => (_: unknown, newVal: Domain | Org) => {
    const copy = [...state.role.permissions];
    copy[idx].params = {
      publicFolders: true,
      domain: newVal,
    };
    setState({
      ...state, 
      role: {
        ...state.role,
        permissions: copy,
      },
    });
  }

  const handleSetPublicFolders = (idx: number) => (e: ChangeEvent) => {
    const copy = [...state.role.permissions];
    // TS things
    if (!copy[idx].params?.domain) return;
    copy[idx].params = {
      publicFolders: e.target.checked,
      domain: copy[idx].params?.domain,
    };
    setState({
      ...state, 
      role: {
        ...state.role,
        permissions: copy,
      },
    });
  }

  const handleNewRow = () => {
    const copy = [...state.role.permissions];
    copy.push({ permission: '', params: null });
    setState({
      ...state, 
      role: {
        ...state.role,
        permissions: copy,
      },
    });
  }

  const removeRow = (idx: number) => () => {
    const copy = [...state.role.permissions];
    copy.splice(idx, 1);
    setState({
      ...state, 
      role: {
        ...state.role,
        permissions: copy,
      },
    });
  }

  /**
   * Checks if all permissions have proper parameters.
   * @returns boolean, if all permissions are set properly
   */
  const checkProperPermissions = () => {
    const { permissions } = state.role;
    const every = permissions.every(p => {
      if(!p.permission) return false;
      if(["SystemAdmin", "SystemAdminRO", "DomainPurge", "ResetPasswd"].includes(p.permission)) {
        return true;
      }
      if(!p.params) return false;
      return true;
    });
    return every;
  }

  const { loading, snackbar, role } = state;
  const { name, description, users, permissions } = role;
  const orgs = [{ ID: -1, name: 'All'}].concat(Orgs);
  const domains = [{ ID: -1, domainname: 'All', displayname: '' }].concat(Domains);
  const writable = context.includes(SYSTEM_ADMIN_WRITE);
  return (
    <ViewWrapper
      snackbar={snackbar}
      onSnackbarClose={() => setState({ ...state, snackbar: '' })}
      loading={loading}
    >
      <Paper className={classes.paper} elevation={1}>
        <Grid container>
          <Typography
            color="primary"
            variant="h5"
          >
            {t('editHeadline', { item: 'Role' })}
          </Typography>
        </Grid>
        <FormControl className={classes.form}>
          <TextField 
            className={classes.input} 
            label={t("Name")} 
            fullWidth
            autoFocus
            value={name || ''}
            onChange={handleRoleInput('name')}
          />
          <TextField 
            className={classes.input} 
            label={t("Description")} 
            fullWidth
            multiline
            variant="outlined"
            rows={4}
            value={description || ''}
            onChange={handleRoleInput('description')}
          />
          <MagnitudeAutocomplete<User>
            multiple
            value={users || []}
            filterAttribute={'username'}
            onChange={handleAutocomplete('users')}
            className={classes.input} 
            options={Users || []}
            label={t('Users')}
            placeholder={t("Search users") + "..."}
            getOptionKey={(option) => `${option.ID}_${option.domainID}`}
            isOptionEqualToValue={(option, value) => option.ID === value.ID && option.domainID === value.domainID}
          />
          {(permissions || []).map((permission, idx) =>
            <div key={idx} className={classes.row}>
              <TextField
                select
                label={t("Permission")}
                value={permission.permission || ''}
                onChange={handleSelectPermission(idx)}
                fullWidth
                variant="standard"
              >
                {Permissions.map((name: Permission) => (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                ))}
              </TextField>
              {permission.permission.includes('DomainAdmin') /*Read and Write*/ && 
                <MagnitudeAutocomplete<BaseDomain>
                  value={permission.params?.domain as BaseDomain || ""}
                  filterAttribute={'domainname'}
                  onChange={handleSetDomain(idx)}
                  className={classes.rowTextfield} 
                  options={domains || []}
                  label={t('Params')}
                  placeholder={t('Search domains') + "..."}
                  variant="standard"
                  autoSelect
                  fullWidth
                  isOptionEqualToValue={(option, value) => option.ID === value.ID}
                />}
              {permission.permission.includes('DomainAdmin') /*Read and Write*/ && 
              <Tooltip title={t("Give domain admin permissions to manage public folders of this domain")}>
                <FormControlLabel
                  control={
                    <Checkbox
                      value={permission.params?.publicFolders || false}
                      checked={permission.params?.publicFolders || false}
                      onChange={handleSetPublicFolders(idx)}
                      color="primary"
                    />
                  }
                  sx={{
                    textWrap: "nowrap",
                  }}
                  label={t('Public folders')}
                />
              </Tooltip>
              }
              {permission.permission === ORG_ADMIN /*Read and Write*/ && 
                <MagnitudeAutocomplete
                  value={permission.params?.domain as Org}
                  filterAttribute={'name'}
                  onChange={handleSetDomain(idx)}
                  className={classes.rowTextfield} 
                  options={orgs || []}
                  label={t('Params')}
                  placeholder={t('Search organizations') + "..."}
                  variant="standard"
                  autoSelect
                  fullWidth
                  isOptionEqualToValue={(option, value) => option.ID === value.ID}
                />}
              <IconButton size="small" onClick={removeRow(idx)}>
                <Delete fontSize="small" color="error" />
              </IconButton>
            </div>
          )}
          <Grid container className={classes.addButton} sx={{
            justifyContent: "center"
          }}>
            <Button size="small" onClick={handleNewRow}>
              <Add color="primary" />
            </Button>
          </Grid>
        </FormControl>
        <Button
          color="secondary"
          onClick={() => navigate('/roles')}
          style={{ marginRight: 8 }}
        >
          {t('Back')}
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleEdit}
          disabled={!writable
            || !name
            || permissions.length === 0
            || !checkProperPermissions()}
        >
          {t('Save')}
        </Button>
      </Paper>
    </ViewWrapper>
  );
}


export default RoleDetails;
