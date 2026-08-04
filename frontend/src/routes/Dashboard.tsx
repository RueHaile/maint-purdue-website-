import { useState, useEffect, Component } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import MaintenanceCalendar from '../components/MaintenanceCalendar';
import ExportPanel from '../components/ExportPanel';
import QRCodePanel from '../components/QRCodePanel';
import '../App.css';
import AppBanner from '../components/AppBanner';
import { useAuth } from '../context/authContext';
import { STATUS_LABELS, type OperationStatus } from '../types/equipment';

interface EquipmentData {
    id: string;
    name: string;
    operationStatus: OperationStatus;
}

interface LabData {
    id: string;
    name: string;
    createdAt: string;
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

    let equipment: EquipmentData[] = [];

    if (!labId) {
        equipment = labs.flatMap(lab => lab.equipment || []);
    } else {
        const selectedLab = labs.find(lab => lab.id === labId);
        if (selectedLab && selectedLab.equipment) {
            equipment = selectedLab.equipment;
        }
    }

    const sortedEquipment = [...equipment].sort((a, b) => {
        const priorityDiff = STATUS_PRIORITY[a.operationStatus] - STATUS_PRIORITY[b.operationStatus];
        if (priorityDiff !== 0) return priorityDiff;
        return a.name.localeCompare(b.name);
    });

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    {user?.role === 'ADMIN' && (
                        <table>
                            <thead>
                                <tr>
                                    <th>
                                        <Link to="/add"> Add </Link>
                                    </th>
                                </tr>
                                <tr>
                                    <th>
                                        <Link to="/edit"> Edit </Link>
                                    </th>
                                </tr>
                            </thead>
                        </table>
                    )}
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    Labs
                                    {labId && (
                                        <Link to="/" style={{ marginLeft: '10px', fontSize: '0.8rem', fontWeight: 'normal' }}>
                                            (View All)
                                        </Link>
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {labs.map((lab) => (
                                <tr key={lab.id} className={lab.id === labId ? 'selected-lab-row' : ''}>
                                    <td>
                                        <Link to={`/labs/${lab.id}`}>{lab.name}</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {user?.role === 'ADMIN' && (
                        <table>
                            <thead>
                                <tr>
                                    <th>
                                        <Link to="/users">Users</Link>
                                    </th>
                                </tr>
                                <tr>
                                    <th>
                                        <Link to="/applications">Applications</Link>
                                    </th>
                                </tr>
                            </thead>
                        </table>
                    )}

                    {user?.role === 'STUDENT' && (
                        <table>
                            <thead>
                                <tr>
                                    <th>
                                        <Link to="/apply-peer-mentor">Apply to be Peer Mentor</Link>
                                    </th>
                                </tr>
                            </thead>
                        </table>
                    )}
                </div>

                <div className="equipment">
                    {user?.role !== 'STUDENT' && (
                        <div className="dashboard-toolbar">
                            <div className="view-toggle">
                                <button type="button" className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}>Table</button>
                                <button type="button" className={view === 'calendar' ? 'active' : ''} onClick={() => setView('calendar')}>Calendar</button>
                                <button type="button" className={view === 'export' ? 'active' : ''} onClick={() => setView('export')}>Excel</button>
                                <button type="button" className={view === 'qrcode' ? 'active' : ''} onClick={() => setView('qrcode')}>QR Code</button>
                            </div>
                        </div>
                    )}

                    {(view === 'table' || user?.role === 'STUDENT') && (
                        <table>
                            <thead>
                                <tr>
                                    <th>Equipment</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedEquipment.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <Link to={`/equipment/${item.id}`}>{item.name || 'Unnamed Equipment'}</Link>
                                        </td>
                                        <td>
                                            <span className={`status-badge ${item.operationStatus.toLowerCase()}`}>
                                                {STATUS_LABELS[item.operationStatus]}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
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
        </div >
    );
}

export default Dashboard;