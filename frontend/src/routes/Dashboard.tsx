import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import DiscordHeaderButton from '../components/DiscordHeaderButton';
import DiscordReportButton from '../components/DiscordReportButton';
import '../App.css';

interface EquipmentData {
    id: string;
    equipmentName: string;
    overview?: string;
    operationStatus: 'OPERATIONAL' | 'LIMITED' | 'MAINTENANCE_REQUIRED' | 'DOWN';
    dateAcquired: string;
    createdAt: string;
    labId: string;
}

interface LabData {
    id: string;
    name: string;
    building: string;
    campus: string;
    createdAt: string;
    equipment: EquipmentData[];
}

interface ApiData {
    labs: LabData[];
}

const STATUS_PRIORITY: Record<EquipmentData['operationStatus'], number> = {
    'DOWN': 1,
    'MAINTENANCE_REQUIRED': 2,
    'LIMITED': 3,
    'OPERATIONAL': 4
};

function Add() {
    const [labs, setLabs] = useState<LabData[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const { labId } = useParams<{ labId: string }>();
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    useEffect(() => {
        const fetchApi = async () => {
            try {
                setLoading(true);
                const response = await apiClient.get<ApiData>("/");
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
        return a.equipmentName.localeCompare(b.equipmentName);
    });

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    return (
        <div className="dashboard-container">
            <div className="Banner">
                <header>
                    <Link to="/">Maintenance Tracker 3000</Link>
                </header>
                <button type="button" onClick={handleLogout} style={{ marginLeft: 'auto' }}>
                        Logout
                    </button>
                    <DiscordReportButton variant="maintainer" />
                    <DiscordReportButton variant="peer_mentor" />
                    <DiscordHeaderButton />

            </div>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <Link to="/add"> Add </Link>
                                </th>
                            </tr>
                        </thead>
                    </table>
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
                </div>

                <div className="equipment">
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
                                        <Link to={`/equipment/${item.id}`}>{item.equipmentName || 'Unnamed Equipment'}</Link>
                                    </td>
                                    <td>
                                        <span className={`status-badge ${item.operationStatus.toLowerCase()}`}>
                                            {item.operationStatus}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div >
    );
}

export default Add;
