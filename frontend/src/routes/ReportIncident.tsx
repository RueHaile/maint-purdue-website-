import { useState, useEffect, useCallback, type JSXElementConstructor, type ReactElement, type ReactNode, type ReactPortal } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import EquipmentPage from './Equipment';
import AppBanner from '../components/AppBanner';

interface LabDetails {
    id: string;
    name: string;
    equipment: EquipmentDetails[];
    userDefinedDataFields: JSON;
}

interface MaintenanceLog {
    id: string;
    title: string;
    createdAt: string;
}

interface Configuration {
    id: string;
    name: string;
    tasks: ScheduledTask[];
}

interface ScheduledTask {
    id: string;
    taskName: string;
}

interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: 'OPERATIONAL' | 'LIMITED' | 'MAINTENANCE_REQUIRED' | 'DOWN';
    createdAt: string;
    labId: string;
    lab?: LabDetails;
    logs?: MaintenanceLog[];
    configs?: Configuration[];
}

interface Configuration {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
}

interface UserDetails {
    id: string;
    email: string;
}

function ReportIncidentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [lab, setLab] = useState<LabDetails | null>();
    const [loading, setLoading] = useState(true);
    const [incidentReportConfig, setIncidentReportConfig] = useState<Configuration | null>();
    const [dataFields, setDataFields] = useState<Record<string, any>>({
        Prompt1: "Describe what occured:",
        Prompt2: "Described damages/ damaged parts:"
    });
    const [dataFieldCount, setDataFieldCount] = useState<number>(Object.entries(dataFields).length);
    const { user } = useAuth();

    useEffect(() => {
        if (!equipmentId) return;
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                setLab(res.data.lab);
                document.title = `${res.data.name || 'Incident Report'} - Details`;

                if (eq) {
                    setIncidentReportConfig(eq.configs?.find((config) => config.name === "Incident Report Query"));
                    if (incidentReportConfig && incidentReportConfig?.userDefinedDataFields) {
                        setDataFields((incidentReportConfig?.userDefinedDataFields))
                        setDataFieldCount(dataFields.keys.length)
                    }
                }
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const handleSubmit = () => {
        try {
            const title = (document.getElementById(`title`) as HTMLInputElement).value.trim();

            const responses: Record<string, string> = {};
            for (let i = 0; i < dataFieldCount; i++) {
                const key = Object.values(dataFields)[i];
                const response = document.getElementById(`response${i}`) as HTMLInputElement;

                if (key && response) {
                    const prompt = key;
                    const trimmedResponse = response.value.trim();

                    responses[prompt] = trimmedResponse;
                }
            }

            const payload = {
                userId: user?.id,
                equipmentId: equipmentId,
                title: title,
                userDefinedDataFields: responses,
            }


            console.log(payload);
            if (title.localeCompare("") === 0) throw new Error("Name Required");
            toast.promise(
                axios.post("http://localhost:3000/addIncidentReport/", payload),
                {
                    loading: 'Creating log...',
                    success: 'Successfully Created Incident Report',
                    error: (err) => err?.response?.data?.message ?? 'Failed to create incident report',
                }
            );

        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Title Required');
        }
    };

    return (
        <div className="dashboard-container">
            {user && user.role !== 'STUDENT' &&
                <AppBanner></AppBanner>}

            <div>
                <div className="addLog">
                    <>
                        <label>{eq.name} Incident Report</label>
                        {/* <h2><Link to={`/equipment/${equipmentId}`}>⬅{eq.name}</Link></h2>
                        <label> Change Equipment </label>
                        {lab?.equipment.map((equipment) => (
                            <p><button><Link to={`/addMaintenanceLog/${equipment.id}`}>{equipment.name}</Link></button></p>
                        ))} */}

                        <form>
                            <br></br>
                            <>
                                <label> Incident Report Title: </label>
                                <input type="text" id="title"></input>
                                <br></br><br></br>

                                <label>Please Respond to The Following:</label>
                                <br></br>
                                {dataFields && Array.from({ length: dataFieldCount }).map((_, i) => (
                                    <>
                                        <label>{Object.values(dataFields)[i]}</label>
                                        <input type="text" id={`response${i}`} placeholder="value"></input>
                                        <br></br>
                                    </>
                                ))}

                                {(user) && (user.role !== "STUDENT") &&
                                    <div>
                                        <label>Select Equipment Status Change: </label>
                                        <br></br>
                                        <select id='eStatus' defaultValue={eq.operationStatus} >
                                            <option value="" disabled>Select Status</option>
                                            <option value="OPERATIONAL">Operational</option>
                                            <option value="MAINTENANCE_REQUIRED">Maintenance Required</option>
                                            <option value="DOWN">Down</option>
                                            <option value="LOCKED_OUT">Locked Out</option>
                                        </select>
                                    </div>}

                                <button type="button" onClick={handleSubmit}> Post Incident Report </button>

                            </>
                        </form>
                    </>
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default ReportIncidentPage;