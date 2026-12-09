// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { useContext, useMemo } from 'react';
import { Button, Checkbox, FormControl, FormControlLabel, Grid, MenuItem,
  Select, TextField, Typography, Tooltip, Alert, 
  Theme,
  SelectChangeEvent} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { red, yellow } from '@mui/material/colors';
import { DOMAIN_ADMIN_WRITE, selectableUserStatuses, SYSTEM_ADMIN_READ, SYSTEM_ADMIN_WRITE, userTypes } from '../../constants';
import { CapabilityContext } from '../../CapabilityContext';
import MagnitudeAutocomplete from '../MagnitudeAutocomplete';
import HideFromSelect from '../HideFromSelect';
import { useAppSelector } from '../../store';
import { makeStyles } from 'tss-react/mui';
import { Domain } from '@/types/domains';
import { USER_TYPE, USER_STATUS, UserProperties, User } from '../../types/users';
import { ChangeEvent } from '@/types/common';
import { Server } from '@/types/servers';
import { setDateTimeString } from '../../utils';


const useStyles = makeStyles()((theme: Theme) => ({
  form: {
    width: '100%',
    marginTop: theme.spacing(4),
  },
  input: {
    margin: theme.spacing(1, 0, 1, 0),
  },
  flexInput: {
    margin: theme.spacing(1, 1, 1, 1),
    flex: 1,
  },
  quota: {
    border: `1px solid ${theme.palette.primary.main}`,
    margin: theme.spacing(2, 0, 2, 0),
    padding: theme.spacing(0.5),
    borderRadius: '8px',
  },
  graphContainer: {
    padding: theme.spacing(0, 1, 0, 1),
    display: 'flex',
    flex: 1,
    alignItems: 'center',
    marginRight: 16,
  },
  select: {
    minWidth: 60,
  },
  barBackground: {
    width: '100%',
    height: 24,
    backgroundImage: 'linear-gradient(150deg, #949494, #343434)',
    position: 'relative',
  },
  quotaHeadline: {
    marginTop: -16,
    marginBottom: 0,
    padding: theme.spacing(0, 0.5),
    backgroundColor: theme.palette.background.paper,
    position: 'absolute',
  },
  labelContainer: {
    display: 'flex',
    alignItems: 'center',
  },
  adornment: {
    display: 'contents',
  },
}));

type AccountProps = {
  domain: Domain;
  user: {
    ID: number;
    username: string;
    changePassword: boolean;
    lang: string;
    properties: Partial<UserProperties>;
    aliases: string[];
    ldapID: string | null;
    status: number;
    homeserver: Server | null;
    chat: boolean;
    chatAdmin: boolean;
    smtp: boolean;
    privChat: boolean;
    privVideo: boolean;
    privDav: boolean;
    privArchive: boolean;
    privFiles: boolean;
    privEas: boolean;
    privWeb: boolean;
    pop3_imap: boolean;
  };
  sizeUnits: {
    storagequotalimit: number,
    prohibitreceivequota: number,
    prohibitsendquota: number,
  }
  langs: { code: string, name: string }[];
  handleInput: (field: string) => (event: ChangeEvent) => void;
  handleStatusInput: (event: ChangeEvent) => Promise<void>
  handlePropertyChange: (field: keyof UserProperties) => (event: ChangeEvent) => void
  handlePropertyCheckbox: (field: keyof UserProperties) => (event: ChangeEvent) => void
  handleIntPropertyChange: (field: keyof UserProperties) => (event: ChangeEvent) => void
  handleCheckbox: (field: string) => (e: ChangeEvent) => void
  handleUnitChange: (unit: string) => (event: SelectChangeEvent<number>) => void
  handlePasswordChange: () => void;
  rawData: User;
  handleChatUser: (e: ChangeEvent) => void
  handleServer: (_: unknown, newVal: Server) => void
  setState: (innerFunc: <T extends { user: { properties: Partial<UserProperties> } }>(prev: T) => T) => void;
  storageQuotaTooHigh: boolean;
}

const Account = (props: AccountProps) => {
  const { classes } = useStyles();
  const context = useContext(CapabilityContext);
  const { t } = useTranslation();
  const { Servers } = useAppSelector(state => state.servers);

  const formatMSE = (rawMSE?: number) => {
    const exp = Math.log(rawMSE || 0) / Math.log(1024) | 0;
    const res = ((rawMSE || 0) / Math.pow(1024, exp)).toFixed(1);

    return res + '' + (exp === 0 ? 'bytes' : 'kMGTPEZYRQ'[exp - 1] + 'B');
  }

  const calculateGraph = () => {
    const { rawData } = props;
    const {
      messagesizeextended: rawMSE,
      storagequotalimit: rawSTQ=0,
      prohibitreceivequota: rawRQ=0,
      prohibitsendquota: rawSQ=0,
    } = rawData.properties || {};
    const readableMSE = formatMSE(rawMSE);
    const usedSpace = (((rawMSE || 0) / rawSTQ / 1024) * 100 || 0).toFixed(0) + '%';
    const rqPosition = (rawRQ / rawSTQ * 100).toFixed(0) + '%';
    const sqPosition = (rawSQ / rawSTQ * 100).toFixed(0) + '%';
    return <div className={classes.barBackground}>
      <div
        style={{
          position: 'absolute',
          zIndex: 6,
          top: 0,
          width: '100%',
        }}
      >
        <Typography align="center">
          {rawMSE !== undefined ? readableMSE + (!rawSTQ ? "" : ` (${usedSpace})`) : t('Store size indeterminate')}
        </Typography>
      </div>
      {rawSTQ == undefined && <>
        <div
          style={{
            width: usedSpace,
            height: 24,
            background: 'linear-gradient(150deg, #56CCF2, #2F80ED)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        ></div>
        <div
          style={{
            position: 'absolute',
            zIndex: 5,
            width: sqPosition,
            height: 24,
            borderRight: `4px solid ${yellow['500']}`,
            top: 0,
          }}
        ></div>
        <div
          style={{
            position: 'absolute',
            zIndex: 5,
            width: rqPosition,
            height: 24,
            borderRight: `4px solid ${red['500']}`,
            top: 0,
          }}
        ></div>
      </>}
    </div>;
  }

  const getQuotaWarning = () => {
    const {
      messagesizeextended: rawMSE,
      storagequotalimit: rawSTQ,
      prohibitreceivequota: rawRQ,
      prohibitsendquota: rawSQ,
    } = props.rawData.properties || {};
    if(!rawMSE) return "";

    const over100 = [rawSTQ, rawRQ, rawSQ].some(quota => (quota || 0) > 104857600);

    if(over100) {
      return rawMSE > 107374182400 ? t("quotaWarning4") : t("quotaWarning3");
    }
    const over50 = [rawSTQ, rawRQ, rawSQ].some(quota => (quota || 0) > 52428800);
    if(over50) {
      return rawMSE > 53687091200 ? t("quotaWarning2") : t("quotaWarning1");
    }
    return "";
  }

  const quotaWarning = useMemo(getQuotaWarning, [props.rawData]);

  const { user, domain, sizeUnits, handleStatusInput, handlePropertyChange,
    handleIntPropertyChange, handleCheckbox, handleUnitChange, langs,
    handlePasswordChange, handleChatUser, handleServer, handlePropertyCheckbox,
    handleInput, storageQuotaTooHigh, setState } = props;
  const writable = context.includes(DOMAIN_ADMIN_WRITE);
  const { username, status, properties, smtp, pop3_imap, changePassword, lang,  
    ldapID, chat, chatAdmin, privChat, privVideo, privFiles, privArchive, privWeb,
    privEas, privDav, homeserver } = user;
  const { creationtime, displaytypeex, storagequotalimit, prohibitreceivequota,
    prohibitsendquota, attributehidden_gromox, scheduleinfoautoacceptappointments,
    scheduleinfodisallowoverlappingappts, scheduleinfodisallowrecurringappts } = properties;

  return (
    (<FormControl className={classes.form}>
      <Grid container className={classes.input}>
        <TextField
          label={t("Username")}
          value={username || ''}
          style={{ flex: 1, marginRight: 8 }}
          onChange={handleInput('username')}
          slotProps={{
            input: {
              endAdornment: <div style={{ whiteSpace: 'nowrap' }}>@{domain.domainname}</div>,
            }
          }}
        />
        {writable && status !== USER_STATUS.SHARED && ldapID === null && <Button
          variant="contained"
          color="primary"
          onClick={handlePasswordChange}
          size="small"
        >
          {t('Change password')}
        </Button>}
      </Grid>
      {ldapID && <TextField 
        label={t("LDAP ID")}
        className={classes.input}
        value={ldapID || ''}
        disabled
        style={{ flex: 1, marginRight: 8 }}
      />}
      <TextField
        select
        className={classes.input}
        label={t("Mode")}
        fullWidth
        value={status || USER_STATUS.NORMAL}
        onChange={handleStatusInput}
      >
        {selectableUserStatuses.map((status, key) => (
          <MenuItem key={key} value={status.ID}>
            {t(status.name)}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        className={classes.input}
        label={t("Type")}
        fullWidth
        disabled={displaytypeex === USER_TYPE.GROUP}
        value={displaytypeex || USER_TYPE.USER}
        onChange={handlePropertyChange('displaytypeex')}
      >
        {userTypes.map((type, key) => (
          <MenuItem key={key} value={type.ID}>
            {t(type.name)}
          </MenuItem>
        ))}
      </TextField>
      {context.includes(SYSTEM_ADMIN_READ) && <MagnitudeAutocomplete<Server>
        value={homeserver}
        filterAttribute={'hostname'}
        onChange={handleServer}
        className={classes.input} 
        options={Servers}
        label={t('Homeserver')}
        disabled={!context.includes(SYSTEM_ADMIN_WRITE)}
        isOptionEqualToValue={(option, value) => option.ID === value.ID}
      />}
      <TextField
        select
        className={classes.input}
        label={t("Language")}
        fullWidth
        value={(langs.length ? lang || 'en_US' : "")}
        disabled
      >
        {langs.map((l) => (
          <MenuItem key={l.code} value={l.code}>
            {l.code + ": " + l.name}
          </MenuItem>
        ))}
      </TextField>
      <div className={classes.quota}>
        <Typography color="textPrimary" className={classes.quotaHeadline}>{t('Used space')}</Typography>
        <Grid container style={{ marginTop: 8 }}>
          <TextField 
            className={classes.flexInput}
            label={
              <div className={classes.labelContainer}>
                {t("Send quota limit")}
                <div style={{ width: 6, height: 6, backgroundColor: yellow['500'], marginLeft: 4 }}></div>
              </div>
            }
            value={prohibitsendquota !== undefined ? prohibitsendquota : ''}
            onChange={handleIntPropertyChange('prohibitsendquota')}
            slotProps={{
              input: {
                endAdornment:
                    <FormControl className={classes.adornment}>
                      <Select
                        onChange={handleUnitChange('prohibitsendquota')}
                        value={sizeUnits.prohibitsendquota}
                        className={classes.select}
                        variant="standard"
                      >
                        <MenuItem value={1}>MB</MenuItem>
                        <MenuItem value={2}>GB</MenuItem>
                        <MenuItem value={3}>TB</MenuItem>
                      </Select>
                    </FormControl>,
              }
            }}
          />
          <TextField 
            className={classes.flexInput}
            label={
              <div className={classes.labelContainer}>
                {t("Receive quota limit")}
                <div style={{ width: 6, height: 6, backgroundColor: red['500'], marginLeft: 4 }}></div>
              </div>
            }
            value={prohibitreceivequota !== undefined ? prohibitreceivequota : ''}
            onChange={handleIntPropertyChange('prohibitreceivequota')}
            slotProps={{
              input: {
                endAdornment:
                    <FormControl className={classes.adornment}>
                      <Select
                        onChange={handleUnitChange('prohibitreceivequota')}
                        value={sizeUnits.prohibitreceivequota}
                        className={classes.select}
                        variant="standard"
                      >
                        <MenuItem value={1}>MB</MenuItem>
                        <MenuItem value={2}>GB</MenuItem>
                        <MenuItem value={3}>TB</MenuItem>
                      </Select>
                    </FormControl>,
              }
            }}
          />
          <TextField 
            className={classes.flexInput}
            label={
              <div className={classes.labelContainer}>
                {t("Storage quota limit")}
                <div style={{ width: 6, height: 6, backgroundColor: '#ddd', marginLeft: 4 }}></div>
              </div>
            }
            value={storagequotalimit !== undefined ? storagequotalimit : ''}
            onChange={handleIntPropertyChange('storagequotalimit')}
            helperText={storageQuotaTooHigh ? "Mailbox size cannot exceed 3TiB" : ""}
            error={storageQuotaTooHigh}
            slotProps={{
              input: {
                endAdornment:
                    <FormControl className={classes.adornment}>
                      <Select
                        onChange={handleUnitChange('storagequotalimit')}
                        value={sizeUnits.storagequotalimit}
                        className={classes.select}
                        variant="standard"
                      >
                        <MenuItem value={1}>MB</MenuItem>
                        <MenuItem value={2}>GB</MenuItem>
                        <MenuItem value={3}>TB</MenuItem>
                      </Select>
                    </FormControl>,
              }
            }}
          />
          <div className={classes.graphContainer}>
            {calculateGraph()}
          </div>
        </Grid>
        <Grid container>
          {quotaWarning && <Alert style={{ flex: 1, margin: 8 }} severity="warning">
            {quotaWarning}
          </Alert>}
        </Grid>
      </div>
      <HideFromSelect attributehidden_gromox={attributehidden_gromox} setState={setState} />
      <TextField
        className={classes.input}
        label={t("Creation time")}
        fullWidth
        value={setDateTimeString(creationtime || '')}
        onChange={handlePropertyChange('creationtime')}
        disabled
      />
      <Typography sx={{ mt: 1 }}>
        {t("Automatic processing of meeting requests")}
      </Typography>
      <Grid container sx={{ flexDirection: "column", py: 1, px: 2 }}>
        <FormControlLabel
          control={
            <Checkbox
              checked={Boolean(scheduleinfodisallowrecurringappts) || false}
              onChange={handlePropertyCheckbox("scheduleinfodisallowrecurringappts")}
              color="primary"
            />
          }
          label={t('Decline all recurring meeting requests.')}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={Boolean(scheduleinfodisallowoverlappingappts) || false}
              onChange={handlePropertyCheckbox("scheduleinfodisallowoverlappingappts")}
              color="primary"
            />
          }
          label={t('Decline all meeting requests with scheduling conflicts.')}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={Boolean(scheduleinfoautoacceptappointments) || false}
              onChange={handlePropertyCheckbox("scheduleinfoautoacceptappointments")}
              color="primary"
            />
          }
          label={`${t('Accept conflict-free meeting requests')}. (${t("If unchecked, requests will be added to the calendar as tenative only, with no response towards the organizer")})`}
        />
      </Grid>
      <Typography sx={{ mt: 1 }}>
        {t("Features")}
      </Typography>
      <Grid container sx={{ flexDirection: "column", py: 1, px: 2 }}>

        {status !== USER_STATUS.SHARED && <Tooltip
          placement="top-start"
          title={!domain.chat ? "This domain doesn't have a grommunio-chat team" : ''}
        >
          <Grid container>
            <FormControlLabel
              control={
                <Checkbox
                  checked={chat || false}
                  onChange={handleChatUser}
                  color="primary"
                />
              }
              label={t('Create grommunio-chat User')}
              disabled={!domain.chat}
            />
            {context.includes(SYSTEM_ADMIN_READ) && <FormControlLabel
              control={
                <Checkbox
                  checked={chatAdmin || false}
                  onChange={handleCheckbox('chatAdmin')}
                  color="primary"
                />
              }
              disabled={!chat || !domain.chat || !context.includes(SYSTEM_ADMIN_WRITE)}
              label={t('grommunio-chat admin permissions')}
            />}
          </Grid>
        </Tooltip>}
        <Grid container>
          {status !== USER_STATUS.SHARED && <FormControlLabel
            control={
              <Checkbox
                checked={smtp || false }
                onChange={handleCheckbox('smtp')}
                color="primary"
              />
            }
            label={t('Allow SMTP sending (used by POP3/IMAP clients)')}
          />}
          {status !== USER_STATUS.SHARED && <FormControlLabel
            control={
              <Checkbox
                checked={changePassword || false }
                onChange={handleCheckbox('changePassword')}
                color="primary"
              />
            }
            label={t('Allow password changes')}
          />}
          {status !== USER_STATUS.SHARED && <FormControlLabel
            control={
              <Checkbox
                  checked={pop3_imap || privArchive || false /*eslint-disable-line*/}
                onChange={handleCheckbox('pop3_imap')}
                color="primary"
                disabled={privArchive}
              />
            }
            label={t('Allow POP3/IMAP logins')}
          />}
        </Grid>
        {status !== USER_STATUS.SHARED && <Grid container>
          <FormControlLabel
            control={
              <Checkbox
                checked={privChat || false}
                onChange={handleCheckbox('privChat')}
                color="primary"
              />
            }
            disabled={!chat}
            label={t('Allow Chat')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={privVideo || false }
                onChange={handleCheckbox('privVideo')}
                color="primary"
              />
            }
            label={t('Allow Meet')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={privFiles || false }
                onChange={handleCheckbox('privFiles')}
                color="primary"
              />
            }
            label={t('Allow Files')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={privArchive || false}
                onChange={handleCheckbox('privArchive')}
                color="primary"
              />
            }
            label={t('Allow Archive')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={privWeb || false}
                onChange={handleCheckbox('privWeb')}
                color="primary"
              />
            }
            label={t('Allow web')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={privEas || false}
                onChange={handleCheckbox('privEas')}
                color="primary"
              />
            }
            label={t('Allow EAS')}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={privDav || false}
                onChange={handleCheckbox('privDav')}
                color="primary"
                disabled={privFiles}
              />
            }
            label={t('Allow DAV')}
          />
        </Grid>}
      </Grid>
    </FormControl>)
  );
}


export default Account;
