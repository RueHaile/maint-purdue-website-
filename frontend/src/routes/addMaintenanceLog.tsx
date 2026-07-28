import { useState, useEffect, useCallback, type JSXElementConstructor, type ReactElement, type ReactNode, type ReactPortal } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import EquipmentPage from './Equipment';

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

interface UserDetails {
    id: string;
    email: string;
}

function AddMaintenanceLog() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [lab, setLab] = useState<LabDetails | null>();
    const [selectedConfig, setSelectedConfig] = useState<Configuration | null>();
    const [loading, setLoading] = useState(true);
    const [dataFieldCount, setDataFieldCount] = useState<number>(1);
    const [reccomendedKeys] = useState<string[]>(["Description"]);
    const [isSTSelected, setIsSTSelected] = useState<Boolean>(false);

    const { userId } = useParams<{ userId: string }>();
    const [profile, setProfile] = useState<UserDetails | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fetchUser = useCallback(() => {
        if (!userId) return;
        setLoading(true);
        apiClient
            .get<{ user: UserDetails }>(`/users/${userId}`)
            .then((res) => {
                setProfile(res.data.user);
                setError(null);
            })
            .catch((err) => {
                console.error(err);
                setError('Failed to load user profile.');
            })
            .finally(() => setLoading(false));
    }, [userId]);

    useEffect(() => {
        if (!equipmentId) return;
        // sends a get request to backend for api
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
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const addDataField = () => {
        setDataFieldCount(dataFieldCount + 1)
    };

    const removeDataField = () => {
        if (dataFieldCount > 0) {
            setDataFieldCount(dataFieldCount - 1)
        }
    };

    const handleConfigSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedConfig(eq.configs?.find(config => config.id === event.target.value));
    };

    const handleSubmit = () => {
        try {

            fetchUser();
            const logName = (document.getElementById(`lname`) as HTMLInputElement).value.trim();

            const eStatus = (document.getElementById(`eStatus`) as HTMLInputElement).value.trim();

            const dataFields: Record<string, string> = {};
            for (let i = 0; i < dataFieldCount; i++) {
                const key = document.getElementById(`key${i}`) as HTMLInputElement;
                const dataField = document.getElementById(`dataField${i}`) as HTMLInputElement;

                if (key && dataField) {
                    const trimmedKey = key.value.trim();
                    const trimmedDataField = dataField.value.trim();

                    dataFields[trimmedKey] = trimmedDataField;
                }
            }

            if (isSTSelected) {
                const scheduledTaskId = (document.getElementById(`scheduledTask`) as HTMLInputElement).value.trim();
                const STStatus = (document.getElementById(`tStatus`) as HTMLInputElement).value.trim();
                // const userId = 

                const payload = {
                    logName: logName,
                    equipmentId: equipmentId,
                    configId: selectedConfig?.id,
                    scheduledTaskId: scheduledTaskId,
                    scheduledTaskStatus: STStatus,
                    eStatus: eStatus,
                    userDefinedDataFields: dataFields,
                    userId: userId
                };

                console.log(payload);
                if (logName.localeCompare("") === 0) throw new Error("Name Required");
                axios.post("http://localhost:3000/addLog/", payload)
                    .then(() => {
                        console.log("Config Posted");
                    }).catch(err => console.log(err.response.data))
                toast.success('Successfully Created Log');
            }
            else {
                const payload = {
                    logName: logName,
                    equipmentId: equipmentId,
                    configId: selectedConfig?.id,
                    eStatus: eStatus,
                    userDefinedDataFields: dataFields,
                    userId: userId
                }

                console.log(payload);
                if (logName.localeCompare("") === 0) throw new Error("Name Required");
                axios.post("http://localhost:3000/addLog/", payload)
                    .then(() => {
                        console.log("Config Posted");
                    }).catch(err => console.log(err.response.data))
                toast.success('Successfully Created Log');
            }
        } catch {
            toast.error
        }
    };

    return (
        <div className="dashboard-container">
            <div className="Banner">
                <Link to="/">Maintenance Tracker 3000</Link>
            </div>

            <div>
                <div className="addLog">
                    <>
                        <h2><Link to={`/equipment/${equipmentId}`}>⬅{eq.name}</Link></h2>
                        <label> Change Equipment </label>
                        {lab?.equipment.map((equipment) => (
                            <p><button><Link to={`/addMaintenanceLog/${equipment.id}`}>{equipment.name}</Link></button></p>
                        ))}

                        <form>
                            <br></br>
                            <>
                                <label> Maintenance Log Name: </label>
                                <input type="text" id="lname"></input>
                                <br></br><br></br>
                                <label>Select Maintenance Type</label>
                                <br></br>
                                <select id='configSelection' defaultValue={""} onChange={handleConfigSelectChange}>
                                    <option value="">Select a config</option>
                                    {eq.configs?.map((config) =>
                                        <option value={config.id}>{config.name}</option>
                                    )}
                                </select>
                                {
                                    selectedConfig && (
                                        // <pre>
                                        //     {JSON.stringify(selectedConfig, null, 2)}
                                        // </pre>

                                        <><br></br><br></br>
                                            <div margin-left="50px">
                                                <label>Select Scheduled Task: (optional)</label>
                                                <br></br>
                                                <select id='scheduledTask' defaultValue="" onChange={() => { setIsSTSelected(true) }}>
                                                    <option value="">No Selection</option>
                                                    {selectedConfig?.tasks?.map((task) => <option value={task.id}>{task.taskName}</option>
                                                    )}
                                                </select>
                                                {isSTSelected && <><br></br>
                                                    <div>
                                                        <label>Select Task Status Change: </label>
                                                        <br></br>
                                                        <select id='tStatus' defaultValue="" >
                                                            <option value="" disabled>Select Status</option>
                                                            <option value="COMPLETED">Complete</option>
                                                            <option value="CANCELLED">Cancel</option>
                                                            <option value="PENDING">Mark Pending</option>
                                                        </select>
                                                    </div></>
                                                }

                                            </div></>
                                    )}
                                <br></br><br></br>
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
                                </div>

                                <br></br><br></br>
                                <label>Data Field(s):</label>
                                <br></br>
                                <button type="button" onClick={addDataField}>
                                    Add Data Field
                                </button><button type="button" onClick={removeDataField}>
                                    Remove Data Field
                                </button><br></br>
                                {Array.from({ length: dataFieldCount }).map((_, i) => (
                                    <>
                                        <input type="text" id={`key${i}`} placeholder="key" defaultValue={reccomendedKeys[i]}></input>
                                        <input type="text" id={`dataField${i}`} placeholder="value"></input>
                                        <br></br>
                                    </>
                                ))}

                                <button type="button" onClick={handleSubmit}> Add Maintenance Log </button>

                            </>
                        </form>
                    </>
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default AddMaintenanceLog;