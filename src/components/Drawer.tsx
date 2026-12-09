// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { makeStyles } from 'tss-react/mui';
import {
  Drawer,
  Theme,
  useMediaQuery,
} from '@mui/material';
import {
  setDrawerOpen,
} from '../actions/drawer';
import NavigationLinks from './NavigationLinks';
import RetractedNavigationLinks from './RetractedNavigationLinks';
import { useAppDispatch, useAppSelector } from '../store';
import { Domain } from '@/types/domains';


const drawerWidth = 260;
const smallDrawerWidth = 75;

const useStyles = makeStyles()((theme: Theme) => ({
  /* || Side Bar */
  drawerExpanded: {
    [theme.breakpoints.up('lg')]: {
      width: drawerWidth,
    },
  },
  drawerCollapsed: {
    [theme.breakpoints.up('lg')]: {
      width: smallDrawerWidth,
    },
  },
  drawerPaper: {
    width: drawerWidth,
    backgroundColor: theme.palette.mode === 'light' ? '#464748' : '#121315',
    boxShadow: 'rgba(0, 0, 0, 0.06) 0px 5px 5px -3px, rgba(0, 0, 0, 0.043) 0px 8px 10px 1px, rgba(0, 0, 0, 0.035) 0px 3px 14px 2px',
    color: '#e6e6e6',

    overflowX: 'hidden',
    overflowY: 'auto',
    transition: theme.transitions.create('width', {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.leavingScreen,
    }),
    border: "none",
    borderRadius: 0,
  },
}));

type ResponsiveDrawerProps = {
  domains: Domain[];
}

function ResponsiveDrawer({ domains }: ResponsiveDrawerProps) {
  const { classes } = useStyles();
  const { open, expanded } = useAppSelector(state => state.drawer);
  const dispatch = useAppDispatch();

  const lgUpHidden = useMediaQuery(theme => theme.breakpoints.up('lg'));

  const handleToggle = () => {
    dispatch(setDrawerOpen())
  }

  return (
    <nav className={expanded ? classes.drawerExpanded : classes.drawerCollapsed} aria-label="navigation">
      <Drawer
        classes={{
          paper: classes.drawerPaper,
        }}
        slotProps={{
          paper: {
            style: {
              width: expanded || !lgUpHidden ? drawerWidth : smallDrawerWidth
            }
          }
        }}
        variant={!lgUpHidden ? "temporary" : "permanent"}
        open={!lgUpHidden ? open : true}
        onClose={!lgUpHidden ? handleToggle : undefined}
      >
        {expanded || !lgUpHidden ?
          <NavigationLinks domains={domains}/> :
          <RetractedNavigationLinks domains={domains} />}
      </Drawer>
    </nav>
  );
}


export default ResponsiveDrawer;
