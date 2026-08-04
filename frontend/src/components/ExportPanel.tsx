import { useState, useMemo } from 'react';
import ExcelJS from 'exceljs';
import toast from 'react-hot-toast';
import apiClient from '../api/client';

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
    timeSpentMinutes: number | null;
    partsUsed: string | null;
    cost: number | null;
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
    severity: string;
    status: string;
    resolutionNotes: string | null;
    resolvedAt: string | null;
    userDefinedDataFields: Record<string, unknown>;
    createdAt: string;
    user: PersonRef;
    equipment: { name: string; lab: { name: string } };
    resolvedBy: PersonRef | null;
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
            { header: 'Severity', key: 'severity', width: 12 },
            { header: 'Status', key: 'status', width: 14 },
            { header: 'Reported By', key: 'reportedBy', width: 25 },
            { header: 'Reported Date', key: 'createdAt', width: 20 },
            { header: 'Resolved By', key: 'resolvedBy', width: 25 },
            { header: 'Resolved Date', key: 'resolvedAt', width: 20 },
            { header: 'Resolution Notes', key: 'resolutionNotes', width: 40 },
            { header: 'Additional Fields', key: 'extra', width: 40 },
        ];
        sheet.getRow(1).font = { bold: true };

        rows.forEach(row => {
            sheet.addRow({
                lab: row.equipment.lab.name,
                equipment: row.equipment.name,
                title: row.title,
                description: row.description || '',
                severity: row.severity,
                status: row.status,
                reportedBy: personLabel(row.user),
                createdAt: new Date(row.createdAt).toLocaleString(),
                resolvedBy: row.resolvedBy ? personLabel(row.resolvedBy) : '',
                resolvedAt: row.resolvedAt ? new Date(row.resolvedAt).toLocaleString() : '',
                resolutionNotes: row.resolutionNotes || '',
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
            { header: 'Time Spent (min)', key: 'timeSpent', width: 16 },
            { header: 'Parts Used', key: 'partsUsed', width: 25 },
            { header: 'Cost', key: 'cost', width: 12 },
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
                timeSpent: row.timeSpentMinutes ?? '',
                partsUsed: row.partsUsed || '',
                cost: row.cost ?? '',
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
        <div className="add-form-card">
            <div className="add-form-section">
                <span className="add-form-section-title">Report Type</span>
                <div className="item-type-toggle view-toggle">
                    <button type="button" className={reportType === 'incident' ? 'active' : ''} onClick={() => setReportType('incident')}>
                        Incident Report
                    </button>
                    <button type="button" className={reportType === 'log' ? 'active' : ''} onClick={() => setReportType('log')}>
                        Maintenance Log
                    </button>
                </div>
            </div>

            <div className="add-form-section">
                <div className="form-field">
                    <label htmlFor="exportLab">Lab</label>
                    <select id="exportLab" value={selectedLabId} onChange={e => handleLabChange(e.target.value)}>
                        <option value="">All Labs</option>
                        {labs.map(lab => (
                            <option key={lab.id} value={lab.id}>{lab.name}</option>
                        ))}
                    </select>
                </div>
                <div className="form-field">
                    <label htmlFor="exportEquipment">Equipment</label>
                    <select id="exportEquipment" value={selectedEquipmentId} onChange={e => setSelectedEquipmentId(e.target.value)} disabled={!selectedLabId}>
                        <option value="">{selectedLabId ? 'All Equipment in Lab' : 'All Equipment'}</option>
                        {equipmentOptions.map(eq => (
                            <option key={eq.id} value={eq.id}>{eq.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            <button type="button" className="add-submit-button" onClick={handleExport} disabled={isExporting}>
                {isExporting ? 'Generating...' : 'Export to Excel'}
            </button>
        </div>
    );
}

export default ExportPanel;
