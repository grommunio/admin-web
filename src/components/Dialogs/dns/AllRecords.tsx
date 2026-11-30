// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { useEffect, useMemo, useState } from 'react';
import { makeStyles } from 'tss-react/mui';
import { Button, Dialog, DialogContent, DialogTitle, Theme, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Check, CopyAll } from '@mui/icons-material';
import { copyToClipboard } from '../../../utils';
import { DkimPublicKey, DnsCheck } from '@/types/dns';
import { fetchDkimPublicKey } from '../../../actions/domains';
import { useAppDispatch } from '../../../store';
import { DNSDialogProps } from './types';


const useStyles = makeStyles()((theme: Theme) => ({
  commands: {
    background: theme.palette.mode === "light" ? "#fff" : "#000",
    color: theme.palette.mode === "light" ? "#000" : "#fff",
    fontSize: 16,
    marginTop: 8,
    marginBottom: 8,
    padding:8,
    borderRadius: 8,
    textWrap: "nowrap",
    overflowX: "auto",
  },
}));


type ZoneRecord = [name: string, type: string, value: string, found: string | boolean | null];

function dkimRecord(dkimKey: DkimPublicKey, d: string, published: string | null): ZoneRecord {
  const key = (txt: string) => txt.replace(/[\s"]/g, "").split("p=")[1];
  const parts = dkimKey.record.match(/.{1,255}/g) ?? [];
  return [(dkimKey.selector || "dkim") + "._domainkey." + d, "TXT",
    parts.map(part => `"${part}"`).join(" "), !!published && key(published) === key(dkimKey.record)];
}

function zoneRecords(dnsCheck: DnsCheck, domainname: string, dkimKey: DkimPublicKey | null) {
  const { mxRecords } = dnsCheck;
  const hasMx = mxRecords.mxDomain?.length > 1;
  const mx = hasMx ? mxRecords.mxDomain : `mail.${domainname}.`;
  const d = domainname + ".";
  const records: ZoneRecord[] = [
    [d, "MX", "10 " + mx, hasMx],
    [mx, "A", dnsCheck.externalIp || "SERVER_IP", mxRecords.externalDNS],
    ["autodiscover." + d, "CNAME", mx, dnsCheck.autodiscover.externalDNS],
    ["_autodiscover._tcp." + d, "SRV", "0 0 443 " + mx, dnsCheck.autodiscoverSRV.externalDNS],
    ["autoconfig." + d, "CNAME", mx, dnsCheck.autoconfig.externalDNS],
    [d, "TXT", '"v=spf1 a mx -all"', dnsCheck.txt.externalDNS],
    ...(dkimKey ? [dkimRecord(dkimKey, d, dnsCheck.dkim?.externalDNS ?? null)] : []),
    ["_dmarc." + d, "TXT", `"v=DMARC1; p=quarantine; rua=mailto:admin@${domainname}"`, dnsCheck.dmarc.externalDNS],
    ["_caldavs._tcp." + d, "TXT", '"path=/dav"', dnsCheck.caldavTXT.externalDNS],
    ["_caldav._tcp." + d, "TXT", '"path=/dav"', dnsCheck.caldavTXT.externalDNS],
    ["_carddavs._tcp." + d, "TXT", '"path=/dav"', dnsCheck.carddavTXT.externalDNS],
    ["_carddav._tcp." + d, "TXT", '"path=/dav"', dnsCheck.carddavTXT.externalDNS],
    ["_caldavs._tcp." + d, "SRV", "0 0 443 " + mx, dnsCheck.caldavsSRV.externalDNS],
    ["_caldav._tcp." + d, "SRV", "0 0 443 " + mx, dnsCheck.caldavSRV.externalDNS],
    ["_carddavs._tcp." + d, "SRV", "0 0 443 " + mx, dnsCheck.carddavsSRV.externalDNS],
    ["_carddav._tcp." + d, "SRV", "0 0 443 " + mx, dnsCheck.carddavSRV.externalDNS],
    ["_imaps._tcp." + d, "SRV", "0 0 993 " + mx, dnsCheck.imapsSRV.externalDNS],
    ["_imap._tcp." + d, "SRV", "0 0 143 " + mx, dnsCheck.imapSRV.externalDNS],
    ["_pop3s._tcp." + d, "SRV", "0 0 995 " + mx, dnsCheck.pop3sSRV.externalDNS],
    ["_pop3._tcp." + d, "SRV", "0 0 110 " + mx, dnsCheck.pop3SRV.externalDNS],
    ["_submission._tcp." + d, "SRV", "0 0 587 " + mx, dnsCheck.submissionSRV.externalDNS],
  ];
  const width = Math.max(...records.map(([name]) => name.length));
  return records.map(([name, type, value, found]) =>
    `${((found ? ";" : "") + name).padEnd(width + 1)} 3600 IN ${type.padEnd(5)} ${value}`).join("\n");
}

function AllRecords({ onClose, dnsCheck, domain }: DNSDialogProps) {
  const { classes } = useStyles();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [copied, setCopied] = useState(false);
  const [dkimKey, setDkimKey] = useState<DkimPublicKey | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dispatch(fetchDkimPublicKey(domain.ID))
      .then(setDkimKey)
      .catch(() => setDkimKey(null))
      .finally(() => setLoading(false));
  }, []);

  const records = useMemo(() => zoneRecords(dnsCheck, domain.domainname, dkimKey),
    [dnsCheck, domain, dkimKey]);

  const handleCopy = async () => setCopied(await copyToClipboard(records));

  return (
    <Dialog
      open
      maxWidth="xl"
      fullWidth
      onClose={onClose}
      slotProps={{
        transition: {
          onClose: () => setCopied(false)
        }
      }}
    >
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between" }}>
        {t("All DNS records")}
        <Button
          onClick={handleCopy}
          disabled={loading}
          variant='contained'
          size='small'
          sx={{ ml: 1 }}
          startIcon={copied ? <Check /> : <CopyAll />}
        >
          {t(copied ? "Copied" : "Copy")}
        </Button>
      </DialogTitle>
      <DialogContent>
        <Typography>{t("Records that already resolve are commented out. Generate the DKIM key in the DKIM dialog.")}</Typography>
        <pre className={classes.commands} >{records}</pre>
        <Typography variant="caption">Please note: Depending on your environment and DNS configuration some recommendations may vary</Typography>
      </DialogContent>
    </Dialog>
  );
}


export default AllRecords;
