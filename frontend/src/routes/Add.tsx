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

function Dashboard() {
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

    const [selectedValue, setSelectedValue] = useState<string>('');
    const [selectedLabValue, setSelectedLabValue] = useState<string>('');
    const handleSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedValue(event.target.value);
    };

    const handleSelectLabChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedLabValue(event.target.value);
    };



    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    return (
        <div className="dashboard-container">
            <div className="Banner">
                <header>
                    Maintenance Tracker 3000
                    <button type="button" onClick={handleLogout} style={{ marginLeft: 'auto' }}>
                        Logout
                    </button>
                    <DiscordReportButton variant="maintainer" />
                    <DiscordReportButton variant="peer_mentor" />
                    <DiscordHeaderButton />
                </header>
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

                <div className="add">
                    <label htmlFor="item">Choose item type to be added:</label>

                    <select name="item" id="item" value={selectedValue} onChange={handleSelectChange}>
                        <option value="" disabled>Select item type</option>
                        <option value="lab">Lab</option>
                        <option value="equipment">Equipment</option>
                        <option value="config">Config</option>
                    </select>
                    <div>
                        {selectedValue.localeCompare("lab") === 0 ? (
                            <p>lab</p>
                        ) : selectedValue.localeCompare("equipment") === 0 ?
                            (
                                <>
                                    <label htmlFor="labSelection"> Select a Lab: </label>

                                    <select name="lab" id="lab" value={selectedLabValue} onChange={handleSelectLabChange}>
                                        <option value="" disabled>Invalid Option</option>
                                        {labs.map((lab) => (
                                            <option value={lab.name}> {lab.name} </option>
                                        ))}
                                    </select>
                                </>
                            ) : selectedValue.localeCompare("config") === 0 ? (<p>config</p>) : (<p>Inalid Selection</p>)
                        }
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
