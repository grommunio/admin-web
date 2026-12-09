// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { ReactNode } from 'react';
import { Grid, Theme } from '@mui/material';
import { makeStyles } from 'tss-react/mui';


const useStyles = makeStyles()((theme: Theme) => ({
  buttonGrid: {
    padding: theme.spacing(2),
    paddingTop: 0,
  },
  actions: {
    display: 'flex',
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
}));

type TableActionGridProps = {
  children?: ReactNode;
  tf?: ReactNode 
}

function TableActionGrid({ tf, children }: TableActionGridProps) {
  const { classes } = useStyles();
  return (
    <Grid container className={classes.buttonGrid} sx={{
      alignItems: "flex-end"
    }}>
      {children || null}
      <div className={classes.actions}>
        {tf || null}
      </div>
    </Grid>
  );
}


export default TableActionGrid;
