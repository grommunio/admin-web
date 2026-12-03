// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { useEffect, useState } from "react";
import { useAppSelector } from "../store";
import { Tab, Tabs } from "@mui/material";
import { Org } from "@/types/orgs";
import { useTranslation } from "react-i18next";
import TableViewContainer from "../components/TableViewContainer";
import MailboxSettings from "../components/license/MailboxSettings";


const OrgSettings = () => {
  const { t } = useTranslation();
  const { permittedOrgs } = useAppSelector(state => state.profile.Profile);
  const [selectedOrg, setSelectedOrg] = useState<number | null>(null);
  const [snackbar, setSnackbar] = useState("");

  useEffect(() => {
    if(permittedOrgs.length > 0 && !selectedOrg) {
      setSelectedOrg(permittedOrgs[0].ID);
    }
  }, [permittedOrgs]);

  const handleOrgClicked = (_: unknown, orgID: number) => setSelectedOrg(orgID);

  return (
    <TableViewContainer
      headline={t("Organization settings")}
      subtitle={t("Settings that are applied to users within an organization")}
      snackbar={snackbar}
      onSnackbarClose={() => setSnackbar("")}
    >
      <Tabs value={selectedOrg} onChange={handleOrgClicked}>
        {permittedOrgs.map((org: Org) =>
          <Tab
            key={org.ID}
            value={org.ID}
            label={org.name}
          />
        )}
      </Tabs>
      {selectedOrg && <MailboxSettings orgID={selectedOrg} setSnackbar={setSnackbar}/>}
    </TableViewContainer>
  );
}

export default OrgSettings;
