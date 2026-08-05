import { useState, useMemo } from 'react';
import ExcelJS from 'exceljs';
import toast from 'react-hot-toast';
import apiClient from '../api/client';
import { card, input, label as lbl, btnPrimary, btnSecondary } from '../styles/ui';

type ReportType = 'incident' | 'log';

interface EquipmentOption {
    id: string;
    name: string;
}

interface LabOption {
    id: string;
    name: string;
    equipment: EquipmentOption[];
}

interface ExportPanelProps {
    labs: LabOption[];
    defaultLabId?: string;
}

interface PersonRef {
    email: string;
    fullName: string | null;
}

interface LogRow {
    title: string;
    description: string | null;
    userDefinedDataFields: Record<string, unknown>;
    createdAt: string;
    user: PersonRef;
    equipment: { name: string; lab: { name: string } };
    configuration: { name: string } | null;
    scheduledTask: { taskName: string; status: string } | null;
}

interface IncidentRow {
    title: string;
    description: string | null;
    userDefinedDataFields: Record<string, unknown>;
    createdAt: string;
    user: PersonRef;
    equipment: { name: string; lab: { name: string } };
}

const formatDataFields = (fields: Record<string, unknown>) =>
    Object.entries(fields || {}).map(([k, v]) => `${k}: ${v}`).join('; ');

const personLabel = (person: PersonRef) => person.fullName || person.email;

async function downloadWorkbook(workbook: ExcelJS.Workbook, filename: string) {
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

function ExportPanel({ labs, defaultLabId }: ExportPanelProps) {
    const [reportType, setReportType] = useState<ReportType>('incident');
    const [selectedLabId, setSelectedLabId] = useState<string>(defaultLabId || '');
    const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>('');
    const [isExporting, setIsExporting] = useState(false);

    const equipmentOptions = useMemo(() => {
        return labs.find(lab => lab.id === selectedLabId)?.equipment || [];
    }, [labs, selectedLabId]);

    const handleLabChange = (labId: string) => {
        setSelectedLabId(labId);
        setSelectedEquipmentId('');
    };

    const exportIncidents = async (rows: IncidentRow[], labName: string) => {
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Incident Reports');
        sheet.columns = [
            { header: 'Lab', key: 'lab', width: 20 },
            { header: 'Equipment', key: 'equipment', width: 25 },
            { header: 'Title', key: 'title', width: 30 },
            { header: 'Description', key: 'description', width: 40 },
            { header: 'Reported By', key: 'reportedBy', width: 25 },
            { header: 'Reported Date', key: 'createdAt', width: 20 },
            { header: 'Additional Fields', key: 'extra', width: 40 },
        ];
        sheet.getRow(1).font = { bold: true };

        rows.forEach(row => {
            sheet.addRow({
                lab: row.equipment.lab.name,
                equipment: row.equipment.name,
                title: row.title,
                description: row.description || '',
                reportedBy: personLabel(row.user),
                createdAt: new Date(row.createdAt).toLocaleString(),
                extra: formatDataFields(row.userDefinedDataFields),
            });
        });

        await downloadWorkbook(workbook, `${labName} - Incident Reports.xlsx`);
    };

    const exportLogs = async (rows: LogRow[], labName: string) => {
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Maintenance Logs');
        sheet.columns = [
            { header: 'Lab', key: 'lab', width: 20 },
            { header: 'Equipment', key: 'equipment', width: 25 },
            { header: 'Title', key: 'title', width: 30 },
            { header: 'Description', key: 'description', width: 40 },
            { header: 'Configuration', key: 'configuration', width: 25 },
            { header: 'Scheduled Task', key: 'scheduledTask', width: 25 },
            { header: 'Task Status', key: 'taskStatus', width: 15 },
            { header: 'Logged By', key: 'loggedBy', width: 25 },
            { header: 'Date', key: 'createdAt', width: 20 },
            { header: 'Additional Fields', key: 'extra', width: 40 },
        ];
        sheet.getRow(1).font = { bold: true };

        rows.forEach(row => {
            sheet.addRow({
                lab: row.equipment.lab.name,
                equipment: row.equipment.name,
                title: row.title,
                description: row.description || '',
                configuration: row.configuration?.name || '',
                scheduledTask: row.scheduledTask?.taskName || '',
                taskStatus: row.scheduledTask?.status || '',
                loggedBy: personLabel(row.user),
                createdAt: new Date(row.createdAt).toLocaleString(),
                extra: formatDataFields(row.userDefinedDataFields),
            });
        });

        await downloadWorkbook(workbook, `${labName} - Maintenance Logs.xlsx`);
    };

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const params: Record<string, string> = {};
            if (selectedLabId) params.labId = selectedLabId;
            if (selectedEquipmentId) params.equipmentId = selectedEquipmentId;

            const labName = labs.find(l => l.id === selectedLabId)?.name || 'All Labs';

            if (reportType === 'incident') {
                const res = await apiClient.get<IncidentRow[]>('/api/export/incidents', { params });
                await exportIncidents(res.data, labName);
            } else {
                const res = await apiClient.get<LogRow[]>('/api/export/logs', { params });
                await exportLogs(res.data, labName);
            }
            toast.success('Export downloaded');
        } catch (err) {
            console.error(err);
            toast.error('Failed to generate export');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className={`${card} max-w-2xl flex flex-col gap-6`}>
            <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold text-gray-700">Report Type</span>
                <div className="flex gap-2">
                    <button type="button" className={reportType === 'incident' ? btnPrimary : btnSecondary} onClick={() => setReportType('incident')}>
                        Incident Report
                    </button>
                    <button type="button" className={reportType === 'log' ? btnPrimary : btnSecondary} onClick={() => setReportType('log')}>
                        Maintenance Log
                    </button>
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <div>
                    <label htmlFor="exportLab" className={lbl}>Lab</label>
                    <select id="exportLab" value={selectedLabId} onChange={e => handleLabChange(e.target.value)} className={input}>
                        <option value="">All Labs</option>
                        {labs.map(lab => (
                            <option key={lab.id} value={lab.id}>{lab.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="exportEquipment" className={lbl}>Equipment</label>
                    <select id="exportEquipment" value={selectedEquipmentId} onChange={e => setSelectedEquipmentId(e.target.value)} disabled={!selectedLabId} className={input}>
                        <option value="">{selectedLabId ? 'All Equipment in Lab' : 'All Equipment'}</option>
                        {equipmentOptions.map(eq => (
                            <option key={eq.id} value={eq.id}>{eq.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            <button type="button" className={`${btnPrimary} self-start`} onClick={handleExport} disabled={isExporting}>
                {isExporting ? 'Generating...' : 'Export to Excel'}
            </button>
        </div>
    );
}

export default ExportPanel;
