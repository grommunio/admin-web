// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { useEffect, useMemo, useRef, useState } from "react";
import { makeStyles } from 'tss-react/mui';
import { useTranslation } from "react-i18next";
import {
  FormControlLabel,
  Grid,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Typography,
  Switch,
  Portal,
  Snackbar,
  Alert,
  Tooltip,
  ListItemButton,
  TextField,
  InputAdornment,
  MenuItem,
  Theme,
} from "@mui/material";
import { fetchLogsData, fetchLogData } from "../actions/logs";
import { ArrowUpward, Close, CopyAll, Refresh } from "@mui/icons-material";
import TableViewContainer from "../components/TableViewContainer";
import { copyToClipboard, generateFormattedLogLine } from "../utils";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { useAppDispatch, useAppSelector } from "../store";
import { GETUrlParams } from "@/actions/types";
import { LogURLParams } from "@/types/logs";
import { ChangeEvent } from "@/types/common";
import { Moment } from "moment";


const useStyles = makeStyles()((theme: Theme) => ({
  logViewer: {
    display: 'flex',
    flex: 1,
  },
  log: {
    fontSize: 16,
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: '#bbb',
    },
  },
  noticeLog: {
    fontSize: 16,
    fontWeight: 'bold',
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: '#bbb',
    },
  },
  errorLog: {
    fontSize: 16,
    cursor: 'pointer',
    color: 'red',
    '&:hover': {
      backgroundColor: '#bbb',
    },
  },
  paper: {
    flex: 1,
    padding: theme.spacing(1, 1, 1, 1),
    height: 0,
    minHeight: "99%", // Random 1px scroll, which i can't find, so 99% instead of 100%
    position: "relative",
    display: "flex",
    flexDirection: "column",
    marginTop: 0,
  },
  li: {
    cursor: 'pointer',
  },
  selected: {
    background: `${theme.palette.primary.main} !important`,
  },
  list: {
    paddingTop: 0,
    flex: 1,
    overflowY: 'auto',
  }
}));

interface Log {
  message: string;
  time: string;
  level: number;
}

const Logs = () => {
  const { classes } = useStyles();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const logs = useAppSelector(state => state.logs);
  const [state, setState] = useState({
    snackbar: "",
    skip: 0,
    autorefresh: false,
    clipboardMessage: '',
    loading: true,
  });
  const [filename, setFilename] = useState("");
  const [log, setLog] = useState<Log[]>([]);
  const [scrollDivHeight, setScrollDivHeight] = useState(0);
  const [search, setSearch] = useState("");
  const [n, setN] = useState(100);
  const [date, setDate] = useState<Moment | null>(null);
  const fetchInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const nOptions = [100, 500, 1000, 5000];

  const fetch = async (params: GETUrlParams) => await dispatch(fetchLogsData(params));
  const fetchLog = async (filename: string, params?: LogURLParams) =>
    await dispatch(fetchLogData(filename, { n: 100, ...params }));

  useEffect(() => {
    fetch({ sort: "name,asc" })
      .then(() => setState({ ...state, loading: false }))
      .catch(snackbar => setState({ ...state, snackbar, loading: false }));
  }, []);

  useEffect(() => {
    const list = document.getElementById("logsList");
    if(!list) return;
    const newHeight = list.scrollHeight;
    // First fetch
    if(log.length <= 100) {
      // Scroll to bottom
      list.scrollTo({ top: newHeight });
    } else {
      // Keep scrolling position after appending list elements at the top
      list.scrollTo({ top: newHeight - scrollDivHeight });
    }
    // Update previous div height
    setScrollDivHeight(newHeight);
  }, [log]);

  const handleLog = (filename: string) => async () => {
    const freshLog = await fetchLog(filename)
      .catch(snackbar => setState({ ...state, snackbar }));
    if(freshLog) {
      setLog(freshLog.data);
      setFilename(filename);
      setState({ ...state, skip: 0 });
    }
  }

  const handleScroll = async () => {
    if (!date && document.getElementById("logsList")?.scrollTop === 0 && log.length >= 100) {
      const { skip } = state;
      let newLog = await fetchLog(filename, { skip: (skip + 1) * 100 })
        .catch(snackbar => setState({ ...state, snackbar }));
      if(newLog && newLog.data.length > 0) {
        newLog = newLog.data.concat(log);
        setState({ ...state, skip: skip + 1 });
        setLog(newLog);
      }
    }
  }

  const handleButtonScroll = async () => {
    const { skip } = state;
    let newLog = await fetchLog(filename, { skip: (skip + 1) * 100 })
      .catch(snackbar => setState({ ...state, snackbar }));
    if(newLog && newLog.data) {
      newLog = newLog.data.concat(log);
      setState({ ...state, skip: skip + 1 });
      setLog(newLog);
    }
  }

  /*
    Handles autorefresh.
    Appends new logs at the bottom of the list
  */
  const handleRefresh = async () => {
    if(log.length === 0) handleLog(filename)();
    else {
      const lastDate = log[log.length - 1].time;
      let newLog = await fetchLog(filename, { after: lastDate })
        .catch(snackbar => setState({ ...state, snackbar }));
      if(newLog && newLog.data?.length > 0) {
        newLog = log.concat(newLog.data);
        setState({ ...state, skip: 0 });
        setLog(newLog);
      }
    }
  }

  const handleAutoRefresh = ({ target: t }: ChangeEvent) => {
    const checked = t.checked;
    setState({ ...state, autorefresh: checked });
  }

  useEffect(() => {
    const { autorefresh } = state;

    if(autorefresh && !date) fetchInterval.current = setInterval(() => {
      handleRefresh();
    }, 5000);
    else if (fetchInterval.current) {
      clearInterval(fetchInterval.current);
    }

    return () => {
      if (fetchInterval.current) {
        clearInterval(fetchInterval.current);
      }
    }
  }, [state.autorefresh, filename, date]);

  const handleCopyToClipboard = (msg: string) => async () => {
    const success = await copyToClipboard(msg).catch(err => err);
    if(success) {
      setState({ ...state, clipboardMessage: 'copied log line contents into clipboard' });
    }
  }

  const handleSnackbarClose = () => setState({ ...state, clipboardMessage: '' });

  const filteredlogs = useMemo(() => {
    return log.filter(l => l.message.toLowerCase().includes(search.toLowerCase()))
  }, [log, search]);

  const handleDateChange = async (newVal: Moment | null) => {
    setDate(newVal);
    setState({ ...state, skip: 0, autorefresh: false });
    if(!newVal) return;
    const time = newVal.toISOString().replace("T", " ").replace("Z", "");
    const freshLog = await fetchLog(filename, { n, after: time })
      .catch(snackbar => setState({ ...state, snackbar }));
    if(freshLog) {
      setLog(freshLog.data);
    }
  }

  const handleNChange = async (e: ChangeEvent) => {
    const { value } = e.target;
    const intValue = parseInt(value);
    setN(intValue);
    if(date) {
      const time = date.toISOString().replace("T", " ").replace("Z", "");
      const freshLog = await fetchLog(filename, { n: intValue, after: time })
        .catch(snackbar => setState({ ...state, snackbar }));
      if(freshLog) {
        setLog(freshLog.data);
      }
    }
  }

  const handleClear = () => {
    setDate(null);
    handleLog(filename)();
  }

  const { snackbar, autorefresh, clipboardMessage, loading } = state;

  return (
    <TableViewContainer
      headline={t("Logging")}
      subtitle={t("logs_sub")}
      href="https://docs.grommunio.com/admin/administration.html#logs"
      snackbar={snackbar}
      onSnackbarClose={() => setState({ ...state, snackbar: '' })}
      loading={loading}
    >
      <div className={classes.logViewer}>
        <List style={{ width: 200 }}>
          <ListItem>
            <ListItemText
              primary={t("Log files")}
              slotProps={{
                primary: { color: "primary", variant: 'h6' }
              }}
            />
          </ListItem>
          {logs.Logs.map((log: string, idx: number) =>
            <ListItemButton
              key={idx}
              onClick={handleLog(log)}
              className={classes.li}
              selected={log === filename}
              classes={{ selected: classes.selected }}
            >
              <ListItemText
                primary={log}
                slotProps={{
                  primary: { color: "textPrimary" }
                }}
              />
            </ListItemButton>
          )}
        </List>
        <Paper elevation={1} className={classes.paper}>
          <div style={{ display: 'flex', paddingBottom: 8 }}>
            {log.length > 0 && <>
              {!date && <IconButton onClick={handleButtonScroll} size="large">
                <ArrowUpward />
              </IconButton>}
              <Tooltip placement="top" title={t('Copy all')}>
                <IconButton onClick={handleCopyToClipboard(log.map(l => l.message).join('\n'))} size="large">
                  <CopyAll />
                </IconButton>
              </Tooltip>
              <TextField
                value={search}
                onChange={e => setSearch(e.target.value)}
                label={t("Search")}
                style={{ marginRight: 8, minWidth: 200 }}
                slotProps={{
                  input: {
                    endAdornment: <InputAdornment position="end">
                      <IconButton onClick={() => setSearch("")}><Close /></IconButton>
                    </InputAdornment>,
                  }
                }}
              />
            </>}
            {filename && <LocalizationProvider dateAdapter={AdapterMoment}>
              <DateTimePicker
                label="From-time"
                ampm={false}
                timezone="UTC"
                closeOnSelect={false}
                onAccept={handleDateChange}
                value={date}
                sx={{ minWidth: 250 }}
              />
              <Tooltip title={t("Clear date")}>
                <IconButton onClick={handleClear}>
                  <Close />
                </IconButton>
              </Tooltip>
            </LocalizationProvider>}
            {filename && <TextField
              value={n}
              onChange={handleNChange}
              label={t("Count")}
              select
              style={{ width: 169, marginLeft: 8 }}
            >
              {nOptions.map(c => <MenuItem value={c} key={c}>{c}</MenuItem>)}
            </TextField>}
            {filename && <Grid container sx={{
              justifyContent: "flex-end"
            }}>
              <IconButton disabled={!!date} onClick={handleRefresh} style={{ marginRight: 8 }} size="large">
                <Refresh />
              </IconButton>
              <FormControlLabel
                control={
                  <Switch
                    checked={autorefresh && !date}
                    onChange={handleAutoRefresh}
                    name="autorefresh"
                    color="primary"
                    disabled={!!date}
                  />
                }
                label={t("Autorefresh")}
              />
            </Grid>}
          </div>
          {filename && filteredlogs.length ===  0 && <Typography>&lt;no logs&gt;</Typography>}
          <List className={classes.list} id="logsList" onScroll={handleScroll}>
            {filteredlogs.map((log, idx) =>
              <pre
                key={idx}
                className={log.level < 4 ? classes.errorLog : log.level < 6 ? classes.noticeLog : classes.log}
                onClick={handleCopyToClipboard(log.message)}
              >
                <p style={{ margin: 0, display: "inline" }}>{'[' + log.time + ']: '}</p>
                {generateFormattedLogLine(log.message)}
              </pre>
            )}
          </List>
        </Paper>
      </div>
      <Portal>
        <Snackbar
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'center',
          }}
          open={!!clipboardMessage}
          onClose={handleSnackbarClose}
          autoHideDuration={2000}
          transitionDuration={{ appear: 250, enter: 250, exit: 0 }}
        >
          <Alert
            onClose={handleSnackbarClose}
            severity={"success"}
            elevation={6}
            variant="filled"
          >
            {clipboardMessage}
          </Alert>
        </Snackbar>
      </Portal>
    </TableViewContainer>
  );
}


export default Logs;
