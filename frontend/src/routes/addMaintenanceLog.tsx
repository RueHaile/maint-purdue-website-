import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AddMaintenanceLogForm from '../components/AddMaintenanceLogForm';
import AppBanner from '../components/AppBanner';
import type { OperationStatus } from '../types/equipment';

interface EquipmentSummary {
    id: string;
    name: string;
}

interface LabDetails {
    id: string;
    name: string;
    equipment: EquipmentSummary[];
}

interface EquipmentDetails {
    id: string;
    name: string;
    operationStatus: OperationStatus;
    labId: string;
    lab?: LabDetails;
}

function AddMaintenanceLog() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [lab, setLab] = useState<LabDetails | null>();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!equipmentId) return;
        setLoading(true);
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                setLab(res.data.lab);
                document.title = `${res.data.name || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq || !equipmentId) return <div className="error-msg">Equipment not found.</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div>
                <div className="addLog">
                    <label> Change Equipment </label>
                    {lab?.equipment.map((equipment) => (
                        <p key={equipment.id}><button><Link to={`/addMaintenanceLog/${equipment.id}`}>{equipment.name}</Link></button></p>
                    ))}

                    <AddMaintenanceLogForm equipmentId={equipmentId} />
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default AddMaintenanceLog;
