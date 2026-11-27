// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import Drawer from './Drawer';
import AppRoutes from '../Routes';
import TopBar from './TopBar';
import { Domain } from '@/types/domains';
import { makeStyles } from 'tss-react/mui';
import { RoutesProps } from '@/types/misc';
import { useAppSelector } from '@/store';


const useStyles = makeStyles()(() => ({
  mainView: {
    display: "flex",
    flex: 1,
    overflow: "hidden",
    zIndex: 100,
  },
}));


export type LoadableMainViewProps = {
  authenticated: boolean;
  capabilities: string[];
  domains: Domain[];
  routesProps: RoutesProps;
}

export default function LoadableMainView(props: LoadableMainViewProps) {
  const { classes } = useStyles();
  const { publicFolderDomains } = useAppSelector(state => state.profile.Profile);
  const { authenticated, capabilities, domains, routesProps } = props;
  return (
    <div className={classes.mainView}>
      {authenticated &&
        <Drawer domains={domains}/>}
      {authenticated && <TopBar />}
      <AppRoutes
        domains={domains}
        routesProps={routesProps}
        capabilities={capabilities}
        publicFolderDomains={publicFolderDomains}
      />
    </div>
  );
}
