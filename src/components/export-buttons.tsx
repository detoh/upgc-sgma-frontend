'use client';

import { useState } from 'react';
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react';
import api from '@/lib/api';

interface ExportButtonsProps {
  pdfPath: string;    // ex: '/rapports/financier/2026/pdf'
  excelPath: string;  // ex: '/rapports/financier/2026/excel'
  nomFichier: string; // ex: 'rapport-financier-2026'
}

export default function ExportButtons({ pdfPath, excelPath, nomFichier }: ExportButtonsProps) {
  const [loading, setLoading] = useState<'pdf' | 'excel' | null>(null);

  const download = async (format: 'pdf' | 'excel') => {
    setLoading(format);
    try {
      const res = await api.get(format === 'pdf' ? pdfPath : excelPath, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${nomFichier}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert('Erreur lors de l\'export. Réessayez.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex gap-2">
      <button
        onClick={() => download('pdf')}
        disabled={loading !== null}
        className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:bg-gray-300 transition"
      >
        {loading === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
        Export PDF
      </button>
      <button
        onClick={() => download('excel')}
        disabled={loading !== null}
        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:bg-gray-300 transition"
      >
        {loading === 'excel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
        Export Excel
      </button>
    </div>
  );
}