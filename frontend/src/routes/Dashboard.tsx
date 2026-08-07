import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import MaintenanceCalendar from '../components/MaintenanceCalendar';
import ExportPanel from '../components/ExportPanel';
import QRCodePanel from '../components/QRCodePanel';
import AppBanner from '../components/AppBanner';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/authContext';
import { STATUS_LABELS, STATUS_BADGE_COLORS, type OperationStatus } from '../types/equipment';
import {
    pageShell, pageBody, card, badge, btnPrimary, btnSecondary,
    tableWrap, table, thead, thCls, tbodyDivide, tdCls, h3, muted,
} from '../styles/ui';

interface EquipmentData {
    id: string;
    name: string;
    operationStatus: OperationStatus;
}

interface EquipmentRow extends EquipmentData {
    labName: string;
}

interface LabData {
    id: string;
    name: string;
    createdAt: string;
    labOwner?: string | null;
    hasDiscordWebhook: boolean;
    equipment: EquipmentData[];
}

interface ApiData {
    labs: LabData[];
}

const STATUS_PRIORITY: Record<OperationStatus, number> = {
    'LOCKED_OUT': 1,
    'DOWN': 2,
    'MAINTENANCE_REQUIRED_DOWN': 3,
    'MAINTENANCE_REQUIRED_LIMITED': 4,
    'LIMITED': 5,
    'MAINTENANCE_REQUIRED_OPERATIONAL': 6,
    'OPERATIONAL': 7
};

type ViewMode = 'table' | 'calendar' | 'export' | 'qrcode';

function Dashboard() {
    const [labs, setLabs] = useState<LabData[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [view, setView] = useState<ViewMode>('table');
    const { labId } = useParams<{ labId: string }>();
    const { user } = useAuth();

    useEffect(() => {
        const fetchApi = async () => {
            try {
                setLoading(true);
                const response = await axios.get<ApiData>("http://localhost:3000/api");
                setLabs(response.data.labs || []);
                setError(null);
            } catch (err) {
                console.error(err);
                setError("Failed to load dashboard data.");
            } finally {
                setLoading(false);
            }
        };

        fetchApi();
        document.title = 'Dashboard';
    }, []);

    const selectedLab = labId ? labs.find(lab => lab.id === labId) : undefined;

    let equipment: EquipmentRow[] = [];

    if (!labId) {
        equipment = labs.flatMap(lab => (lab.equipment || []).map(eq => ({ ...eq, labName: lab.name })));
    } else if (selectedLab && selectedLab.equipment) {
        equipment = selectedLab.equipment.map(eq => ({ ...eq, labName: selectedLab.name }));
    }

    const sortedEquipment = [...equipment].sort((a, b) => {
        const priorityDiff = STATUS_PRIORITY[a.operationStatus] - STATUS_PRIORITY[b.operationStatus];
        if (priorityDiff !== 0) return priorityDiff;
        return a.name.localeCompare(b.name);
    });

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading...</div>;
    if (error) return <div className="flex-1 flex items-center justify-center text-red-600">{error}</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <Sidebar labs={labs} selectedLabId={labId} />

                <div className="flex-1 flex flex-col gap-4 min-w-0">
                    {user?.role !== 'STUDENT' && (
                        <div className="flex items-center justify-between flex-wrap gap-3">
                            <div className="flex gap-2">
                                <button type="button" className={view === 'table' ? btnPrimary : btnSecondary} onClick={() => setView('table')}>Table</button>
                                <button type="button" className={view === 'calendar' ? btnPrimary : btnSecondary} onClick={() => setView('calendar')}>Calendar</button>
                                <button type="button" className={view === 'export' ? btnPrimary : btnSecondary} onClick={() => setView('export')}>Excel</button>
                                <button type="button" className={view === 'qrcode' ? btnPrimary : btnSecondary} onClick={() => setView('qrcode')}>QR Code</button>
                            </div>
                        </div>
                    )}

                    {(view === 'table' || user?.role === 'STUDENT') && selectedLab && (
                        <div className={card}>
                            <h3 className={h3}>{selectedLab.name}</h3>
                            <div className={`${muted} flex flex-wrap gap-x-6 gap-y-1 mt-1`}>
                                <span>Owner: {selectedLab.labOwner || 'Unassigned'}</span>
                                <span>Discord Webhook Configured: {selectedLab.hasDiscordWebhook ? 'Yes' : 'No'}</span>
                            </div>
                        </div>
                    )}

                    {(view === 'table' || user?.role === 'STUDENT') && (
                        <div className={`${card} ${tableWrap}`}>
                            <table className={table}>
                                <thead className={thead}>
                                    <tr>
                                        <th className={thCls}>Equipment</th>
                                        {!labId && <th className={thCls}>Lab</th>}
                                        <th className={thCls}>Status</th>
                                    </tr>
                                </thead>
                                <tbody className={tbodyDivide}>
                                    {sortedEquipment.map((item) => (
                                        <tr key={item.id}>
                                            <td className={tdCls}>
                                                <Link to={`/equipment/${item.id}`} className="text-indigo-600 hover:text-indigo-700 font-medium">
                                                    {item.name || 'Unnamed Equipment'}
                                                </Link>
                                            </td>
                                            {!labId && <td className={tdCls}>{item.labName}</td>}
                                            <td className={tdCls}>
                                                <span className={badge(STATUS_BADGE_COLORS[item.operationStatus])}>
                                                    {STATUS_LABELS[item.operationStatus]}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {view === 'calendar' && <MaintenanceCalendar labId={labId} />}

                    {view === 'export' && user?.role !== 'STUDENT' && (
                        <ExportPanel labs={labs} defaultLabId={labId} />
                    )}

                    {view === 'qrcode' && user?.role !== 'STUDENT' && (
                        <QRCodePanel labs={labs} defaultLabId={labId} />
                    )}
                </div>
            </div>
        </div>
    );
}

export default Dashboard;