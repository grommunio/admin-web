// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import React, { useContext, useEffect, useState } from 'react';
import { Paper, Table, TableHead, TableRow, TableCell,
  TableBody, Typography, Button, Grid, TableSortLabel,
  CircularProgress, Tooltip, List, ListItemButton, ListItemText, ListItemIcon, 
  TextField,
  MenuItem,
  FormControlLabel,
  Checkbox,
  useMediaQuery,
  Theme} from '@mui/material';
import IconButton from '@mui/material/IconButton';
import Delete from '@mui/icons-material/Delete';
import { fetchUsersData, checkLdapUsers, setFilterState } from '../actions/users';
import { syncLdapUsers } from '../actions/ldap';
import AddUser from '../components/Dialogs/AddUser';
import DeleteUser from '../components/Dialogs/DeleteUser';
import CheckLdapDialog from '../components/Dialogs/CheckLdapDialog';
import { CapabilityContext } from '../CapabilityContext';
import { DOMAIN_ADMIN_WRITE, userTypes } from '../constants';
import TableViewContainer from '../components/TableViewContainer';
import TaskCreated from '../components/Dialogs/TaskCreated';
import SearchTextfield from '../components/SearchTextfield';
import { generatePropFilterString, getUserModeString, getUserTypeString, setDateTimeString } from '../utils';
import { AccountCircle, CheckCircleOutlineOutlined, Groups, WarningAmber } from '@mui/icons-material';
import TableActionGrid from '../components/TableActionGrid';
import { useNavigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '../store';
import { useTranslation } from 'react-i18next';
import { useTable } from '../hooks/useTable';
import { FetchUserParams, USER_TYPE, USER_STATUS, UserListItem } from '../types/users';
import { makeStyles } from 'tss-react/mui';
import { SyncLdapParams } from '@/types/ldap';
import { ChangeEvent, DomainViewProps } from '@/types/common';


const useStyles = makeStyles()((theme: Theme) => ({
  tablePaper: {
    margin: theme.spacing(3, 2, 3, 2),
    borderRadius: 6,
  },
  circularProgress: {
    margin: theme.spacing(1, 0, 1, 0),
  },
  newButton: {
    marginRight: 8,
  },
  count: {
    marginLeft: 16,
  },
  barBackground: {
    width: '100%',
    height: 20,
    backgroundColor: '#ddd',
  },
  flexRow: {
    display: 'flex',
    alignItems: 'center',
  },
  icon: {
    marginRight: 8,
  },
  filterRow: {
    display: 'flex',
    marginLeft: 16,
  }
}));


const Users = ({ domain }: DomainViewProps) => {
  const { classes } = useStyles();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [state, setState] = useState({
    snackbar: '',
    checking: false,
    taskMessage: '',
    taskID: -1,
  });
  const { Users, count, showDeactivated, match, mode, type } = useAppSelector(state => state.users);
  const context = useContext(CapabilityContext);
  const navigate = useNavigate();

  const fetchTableData = async (domainID: number, params: FetchUserParams) =>
    await dispatch(fetchUsersData(domainID, {...params }));
  const check = async () => await dispatch(checkLdapUsers({ domain: domain.ID }));
  const sync = async (params: SyncLdapParams, domainID: number) => await dispatch(syncLdapUsers(params, domainID));

  const table = useTable<UserListItem>({
    fetchTableData,
    domain,
    defaultState: { orderBy: 'username', suppressFetch: true },
  });

  const {
    tableState,
    clearSnackbar,
    handleAdd,
    handleAddingSuccess,
    handleAddingClose,
    handleAddingError,
    handleDelete,
    handleDeleteClose,
    handleDeleteError,
    handleDeleteSuccess,
    handleEdit,
    handleRequestSort,
  } = table;

  const columns = [
    { label: 'Username', value: 'username', sortable: true },
    { label: 'Mode', value: 'mode', sortable: true },
    { label: 'Type', value: 'displaytypeex', sortable: true },
    { label: 'Display name', value: 'displayname', sortable: true },
    { label: 'LDAP ID', value: 'ldapID', sortable: false },
    { label: 'Storage quota limit', value: 'storagequotalimit', sortable: true },
    { label: 'Creation time', value: "creationtime", sortable: true },
  ];

  const getUserStatuses = (): number[] => {
    const statuses = [];
    if(showDeactivated) statuses.push(USER_STATUS.DEACTIVATED);
    if (mode != -1) {
      statuses.push(mode);
    }
    else statuses.push(USER_STATUS.NORMAL, USER_STATUS.SHARED, USER_STATUS.ADMIN);
    return statuses;
  }

  const getFilterProp = () => (
    generatePropFilterString({
      displaytypeex: type === USER_TYPE.ALL ? userTypes.map(t => t.ID) : type,
    })
  );

  const handleScroll = () => {
    table.handleScroll(Users, count, {
      filterProp: getFilterProp(),
      status: getUserStatuses(),
      match: match || undefined,
    });
  };

  useEffect(() => {
    fetchTableData(domain.ID, {
      sort: orderBy + "," + order,
      filterProp: getFilterProp(),
      status: getUserStatuses(),
      match: match || undefined,
    })
      .catch(err => err);
  }, [showDeactivated, mode, type, match]);

  const handleNavigation = (path: string) => (event: React.MouseEvent) => {
    event.preventDefault();
    navigate(`/${path}`);
  }

  const getMaxSizeFormatting = (size?: number) => {
    if(!size) return '';
    if(size % 1073741824 === 0) {
      return size / 1073741824 + ' TB';
    } else if (size % 1048576 === 0) {
      return size / 1048576 + ' GB';
    } else if (size % 1024 === 0) {
      return size / 1024 + ' MB';
    } else {
      return size + ' KiB';
    }
  }

  const handleUserSync = (importUsers: boolean) => () => {
    sync({ import: importUsers }, domain.ID)
      .then(response => {
        if(response?.taskID) {
          // Background task was created -> Show task dialog
          setState({
            ...state,
            taskMessage: response.message || 'Task created',
            taskID: response.taskID,
          });
        } else {
          // No task created -> Reload table data
          const { order, orderBy, match } = tableState;
          setState({ ...state, snackbar: 'Success!' });
          fetchTableData(domain.ID, {
            sort: orderBy + ',' + order,
            filterProp: getFilterProp(),
            status: getUserStatuses(),
            match: match || undefined,
          })
            .catch(msg => setState({ ...state, ...state,snackbar: msg }));
        }
      })
      .catch(msg => setState({ ...state, snackbar: msg }));
  }

  const handleTaskClose = () => setState({
    ...state,
    taskMessage: "",
    taskID: -1,
  })

  const checkUsers = async () => {
    setState({ ...state, checking: true });
  }

  const handleCheckClose = () => setState({ ...state, checking: false });

  const handleSnackbarClose = () => {
    setState({ ...state, snackbar: '' });
    clearSnackbar();
  }

  const handleSort = (orderBy: string) => () => {
    handleRequestSort(orderBy, {
      filterProp: getFilterProp(),
      status: getUserStatuses(),
      match: match || undefined,
    })();
  }

  const handleSelect = (field: string) => (e: ChangeEvent) => {
    dispatch(setFilterState(field, e.target.value));
  };

  const handleMatch = (e: ChangeEvent) => {
    dispatch(setFilterState("match", e.target.value));
  };

  const { loading, order, orderBy, snackbar, adding, deleting } = tableState;
  const writable = context.includes(DOMAIN_ADMIN_WRITE);
  const { checking, taskMessage, taskID } = state;

  const userCounts = Users.reduce((prev: { normal: number, group: number, shared: number }, curr: UserListItem) => {
    const isGroup = curr.properties?.displaytypeex === USER_TYPE.GROUP;
    const shared = curr.status === USER_STATUS.SHARED;
    return {
      normal: prev.normal + (!shared && !isGroup ? 1 : 0),
      group: prev.group + (isGroup ? 1 : 0),
      shared: prev.shared + (shared && !isGroup ? 1 : 0),
    }
  }, { normal: 0, group: 0, shared: 0 });

  const lgUpHidden = useMediaQuery(theme => theme.breakpoints.up('lg'));
  const lgDownHidden = useMediaQuery(theme => theme.breakpoints.down('lg'));

  return (
    <TableViewContainer
      handleScroll={handleScroll}
      headline={t("Users")}
      subtitle={t('users_sub')}
      href="https://docs.grommunio.com/admin/administration.html#users"
      snackbar={snackbar || state.snackbar}
      onSnackbarClose={handleSnackbarClose}
      loading={loading}
    >
      <TableActionGrid
        tf={<SearchTextfield
          value={match}
          onChange={handleMatch}
          placeholder={t("Search users")}
        />}
      >
        <Button
          variant="contained"
          color="primary"
          onClick={handleAdd}
          className={classes.newButton}
          disabled={!writable}
        >
          {t('New user')}
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleNavigation(domain.ID + '/ldap')}
          className={classes.newButton}
          disabled={!writable}
        >
          {t('Search in LDAP')}
        </Button>
        <Tooltip placement="top" title={t("Synchronize imported users for this domain")}>
          <Button
            variant="contained"
            color="primary"
            className={classes.newButton}
            onClick={handleUserSync(false)}
            disabled={!writable}
          >
            {t('Sync LDAP')}
          </Button>
        </Tooltip>
        <Tooltip
          placement="top"
          title={t("Import new users from LDAP for this domain") + " " + t("and synchronize previously imported ones")}
        >
          <Button
            variant="contained"
            color="primary"
            className={classes.newButton}
            onClick={handleUserSync(true)}
            disabled={!writable}
          >
            {t('Import LDAP')}
          </Button>
        </Tooltip>
        <Tooltip
          placement="top"
          title={t("Check status of imported users of this domain")}
        >
          <Button
            variant="contained"
            color="primary"
            onClick={checkUsers}
            disabled={!writable}
          >
            {t('Check LDAP')}
          </Button>
        </Tooltip>
      </TableActionGrid>
      <div className={classes.filterRow}>
        <TextField
          label={t("Mode")}
          select
          value={mode}
          onChange={handleSelect("mode")}
          size='small'
          sx={{ width: 100, mr: 1 }}
        >
          <MenuItem value={-1}>All</MenuItem>
          <MenuItem value={USER_STATUS.NORMAL}>Normal</MenuItem>
          <MenuItem value={USER_STATUS.ADMIN}>Admin</MenuItem>
          <MenuItem value={USER_STATUS.SHARED}>Shared</MenuItem>
        </TextField>
        <TextField
          label={t("Type")}
          select
          value={type}
          onChange={handleSelect("type")}
          size='small'
          sx={{ width: 100, mr: 1 }}
        >
          <MenuItem value={USER_TYPE.ALL}>All</MenuItem>
          <MenuItem value={USER_TYPE.USER}>Normal</MenuItem>
          <MenuItem value={USER_TYPE.ROOM}>Room</MenuItem>
          <MenuItem value={USER_TYPE.EQUIPMENT}>Equipment</MenuItem>
        </TextField>
        <FormControlLabel
          control={<Checkbox
            checked={showDeactivated}
            onChange={() => dispatch(setFilterState("showDeactivated", !showDeactivated))}
          />}
          label="Show deactivated"
        />
      </div>
      <Typography className={classes.count} color="textPrimary">
        {t("showingUser", { count: Users.length })}
        {` (${userCounts.normal} ${t("normal")}, ${userCounts.shared} ${t("shared")})`}
      </Typography>
      <Paper className={classes.tablePaper} elevation={1}>
        {!lgDownHidden &&
          <Table size="small">
            <TableHead>
              <TableRow>
                {columns.map(({ label, value, sortable }) =>
                  <TableCell key={value}>
                    <TableSortLabel
                      disabled={!sortable}
                      active={orderBy === value}
                      direction={orderBy === value ? order : 'asc'}
                      onClick={handleSort(value)}
                    >
                      {t(label)}
                    </TableSortLabel>
                  </TableCell>
                )}
                <TableCell padding="checkbox"></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {Users.map((obj: UserListItem, idx: number) => {
                const properties = obj.properties || {};
                return (
                  <TableRow
                    key={idx}
                    hover
                    onClick={handleEdit('/' + domain.ID + '/users/' +  obj.ID)}
                  >
                    <TableCell>
                      <div className={classes.flexRow}>
                        {properties.displaytypeex === USER_TYPE.GROUP ?
                          <Groups className={classes.icon} fontSize='small'/> :
                          <AccountCircle className={classes.icon} fontSize='small'/>
                        }
                        {obj.username}
                      </div>
                    </TableCell>
                    <TableCell>
                      {t(getUserModeString(obj.status))}
                    </TableCell>
                    <TableCell>
                      {t(getUserTypeString(properties.displaytypeex))}
                      {obj.status === USER_STATUS.SHARED && ` (${t("Shared")})`}
                      {obj.status === USER_STATUS.DEACTIVATED && ` (${t("Deactivated")})`}
                    </TableCell>
                    <TableCell>{properties.displayname}</TableCell>
                    <TableCell>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {obj.ldapID && obj.ldapSyncState === 2 &&
                          <Tooltip placement='left' title={t("Failed to sync user during the previous LDAP sync")}>
                            <WarningAmber fontSize='small' color='warning'/>
                          </Tooltip>
                        }
                        {obj.ldapID && obj.ldapSyncState === 1 &&
                          <Tooltip placement='left' title={t("Successfully synced during the previous LDAP sync")}>
                            <CheckCircleOutlineOutlined fontSize='small' color='success'/>
                          </Tooltip>
                        }
                        {obj.ldapID || ''}
                      </div>
                    </TableCell>
                    <TableCell>
                      {properties.storagequotalimit && properties.storagequotalimit >= 0 ?
                        getMaxSizeFormatting(properties.storagequotalimit) : "0 MB"}
                    </TableCell>
                    <TableCell>{setDateTimeString(properties.creationtime)}</TableCell>
                    <TableCell align="right">
                      {writable && <IconButton onClick={handleDelete(obj)} size="small">
                        <Delete color="error" fontSize="small"/>
                      </IconButton>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>}
        {!lgUpHidden &&
          <List>
            {Users.map((obj: UserListItem, idx: number) => 
              <ListItemButton
                key={idx}
                onClick={handleEdit('/' + domain.ID + '/users/' + obj.ID)}
                divider
              >
                <ListItemIcon>
                  {obj.properties?.displaytypeex === USER_TYPE.GROUP ?
                    <Groups className={classes.icon} fontSize='small'/> :
                    <AccountCircle className={classes.icon} fontSize='small'/>
                  }
                </ListItemIcon>
                <ListItemText
                  primary={obj.username || ''}
                  secondary={obj.properties?.displayname || ''}
                />
              </ListItemButton>
            )}
          </List>}
        {(Users.length < count) && <Grid container sx={{
          justifyContent: "center"
        }}>
          <CircularProgress color="primary" className={classes.circularProgress}/>
        </Grid>}
      </Paper>
      <AddUser
        open={adding}
        onSuccess={handleAddingSuccess}
        onError={handleAddingError}
        domain={domain}
        onClose={handleAddingClose}
      />
      <DeleteUser
        open={!!deleting}
        onSuccess={handleDeleteSuccess}
        onClose={handleDeleteClose}
        onError={handleDeleteError}
        domainID={domain.ID}
        user={deleting}
      />
      <CheckLdapDialog
        open={checking}
        onClose={handleCheckClose}
        onError={handleDeleteError}
        checkAction={check}
        domain={domain}
      />
      <TaskCreated
        message={taskMessage}
        taskID={taskID}
        onClose={handleTaskClose}
      />
    </TableViewContainer>
  );
}


export default Users;
