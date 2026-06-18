import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';

interface EquipmentData {
    name: string;
    status: string;
}

interface labData {
    id: string;
    name: string;
}

interface ApiData {
    labs: labData[];
    equipment: EquipmentData[];
}

function Dashboard() {
    const [labs, setArrayL] = useState<labData[]>([]);
    const [equipment, setArrayE] = useState<EquipmentData[]>([]);

    const fetchApi = async () => {
        try {
            const response = await axios.get<ApiData>("http://localhost:3000/api");
            setArrayL(response.data.labs || []);
            setArrayE(response.data.equipment || []);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    useEffect(() => {
        fetchApi();
    }, []);

    return (
        <>
            <div className="Banner">
                <header>Maintenance Tracker 3000</header>
            </div>

            <div className="sidebar-left">
                <table>
                    <thead>
                        <tr><th>Labs</th></tr>
                    </thead>
                    <tbody>
                        {labs.map((lab, index) => (
                            <tr key={index}>
                                <td>
                                    <Link to={`/labs/${lab.id}`}>
                                        {lab.name}
                                    </Link>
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
                        {equipment.map((item, index) => (
                            <tr key={index}>
                                <td>
                                    <Link to={`/equipment/${item.name}`}>
                                        {item.name}
                                    </Link>
                                </td>
                                <td>
                                    {item.status}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

export default Dashboard;