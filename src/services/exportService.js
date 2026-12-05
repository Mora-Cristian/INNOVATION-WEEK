import { Platform, Share } from 'react-native';

import { toDateKey } from '../utils/date';
import { reportToCsv } from './reportService';

/**
 * Esporta il report personale in CSV.
 * Web: scarica un file. Android/iOS: apre il pannello di condivisione.
 */
export async function exportReportCsv(report) {
  const csv = `\uFEFF${reportToCsv(report)}`;
  const username = String(report?.user?.username ?? 'utente')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 24);
  const filename = `safeclick-report-${username || 'utente'}-${toDateKey()}.csv`;

  if (Platform.OS === 'web') {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') {
      throw new Error('Download CSV non disponibile in questo ambiente.');
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return { method: 'download', filename };
  }

  const result = await Share.share({
    title: 'Report personale SafeClick',
    message: csv,
  });

  return {
    method: 'share',
    filename,
    shared: result.action === Share.sharedAction,
  };
}
