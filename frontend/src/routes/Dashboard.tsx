import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';

interface EquipmentData {
    id: string;
    name: string;
    status: 'Operational' | 'Limited' | 'Maintenance Required' | 'Down';
    labId: string;
}

interface LabData {
    id: string;
    name: string;
}

interface ApiData {
    labs: LabData[];
    equipment: EquipmentData[];
}

function Dashboard() {
    const [labs, setLabs] = useState<LabData[]>([]);
    const [equipment, setEquipment] = useState<EquipmentData[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const fetchApi = async () => {
        try {
            setLoading(true);
            const response = await axios.get<ApiData>("http://localhost:3000/api");
            setLabs(response.data.labs || []);
            setEquipment(response.data.equipment || []);
            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to load dashboard data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApi();
        document.title = 'Dashboard';
    }, []);

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    return (
        <div className="dashboard-container">
            <div className="Banner">
                <header>Maintenance Tracker 3000</header>
            </div>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr><th>Labs</th></tr>
                        </thead>
                        <tbody>
                            {labs.map((lab) => (
                                <tr key={lab.id}>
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
                            {equipment.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        <Link to={`/equipment/${item.id}`}>{item.name}</Link>
                                    </td>
                                    <td>
                                        <span className={`status-badge ${item.status.toLowerCase().replace(' ', '-')}`}>
                                            {item.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;