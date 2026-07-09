import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppBanner from '../components/AppBanner';
import '../App.css';

interface Lab {
    id: string;
    name: string;
}

interface ApiData {
    labs: Lab[];
}

function Add() {
    const [labs, setLabs] = useState<Lab[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const { labId } = useParams<{ labId: string }>();
    const { user } = useAuth();
    const [selectedValue, setSelectedValue] = useState<string>('');
    const [selectedLabId, setSelectedLabId] = useState<string>('');
    const [dataFieldCount, setDataFieldCount] = useState<number>(0);
    const [reccomendedKeys, setReccomendedKeys] = useState<string[]>([]);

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

    // Used to select what item you are adding to the db
    const handleSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedValue(event.target.value);
        if (event.target.value.localeCompare("lab") === 0) {
            setDataFieldCount(3)
            setReccomendedKeys(["Description", "Campus", "Building"])
        }
        if (event.target.value.localeCompare("equipment") === 0) {
            setDataFieldCount(1)
            setReccomendedKeys(["Description"])
        }
    };

    // Used to select what lab equipment is added to
    const handleSelectLabChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedLabId(event.target.value);
    };

    const addDataField = () => {
        setDataFieldCount(dataFieldCount + 1)
    };

    const removeDataField = () => {
        if (dataFieldCount > 0) {
            setDataFieldCount(dataFieldCount - 1)
        }
    };

    const handleAddLabSubmit = () => {

        const labName = (document.getElementById(`lname`) as HTMLInputElement).value.trim();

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

        const payload = { labName: labName, userDefinedDataFields: dataFields };
        apiClient.post("/labs", payload)
            .then(() => {
                toast.success('Successfully Created Lab');
            }).catch(err => {
                console.error(err.response?.data);
                toast.error('Failed to create lab');
            });
    };

    const handleAddEquipmentSubmit = () => {

        const equipmentName = (document.getElementById(`ename`) as HTMLInputElement).value.trim();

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

        const payload = { equipmentName: equipmentName, labId: selectedLabId, userDefinedDataFields: dataFields };
        apiClient.post("/equipment", payload)
            .then(() => {
                toast.success('Successfully Created Equipment');
            }).catch(err => {
                console.error(err.response?.data);
                toast.error('Failed to create equipment');
            });
    };

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    if (user?.role !== 'ADMIN') {
        return (
            <div className="dashboard-container">
                <AppBanner />
                <div className="dashboard-body">
                    <div className="add">
                        <p>You do not have permission to add labs or equipment. This page is restricted to admins.</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-container">
            <AppBanner />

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
                    </select>
                    <br></br><br></br>
                    <div>
                        {selectedValue.localeCompare("lab") === 0 ? (
                            <>
                                <form>
                                    <label> Lab Name </label>
                                    <input type="text" id="lname"></input>
                                    <br></br><br></br>
                                    <label>Data Field(s)</label>
                                    <br></br>
                                    <button type="button" onClick={addDataField}>
                                        Add Data Field
                                    </button>
                                    <button type="button" onClick={removeDataField}>
                                        Remove Data Field
                                    </button>
                                    <br></br>
                                    {Array.from({ length: dataFieldCount }).map((_, i) => (
                                        <>
                                            <input type="text" id={`key${i}`} placeholder="key" defaultValue={reccomendedKeys[i]}></input>
                                            <input type="text" id={`dataField${i}`} placeholder="value"></input>
                                            <br></br>
                                        </>
                                    ))}
                                    <button type="button" onClick={handleAddLabSubmit}> Add Lab </button>
                                </form>
                            </>
                        ) : selectedValue.localeCompare("equipment") === 0 && (
                            <>
                                <form>
                                    <label> Select a Lab: </label>

                                    <select name="lab" id="lab" value={selectedLabId} onChange={handleSelectLabChange}>
                                        <option value="" disabled>Invalid Option</option>
                                        {labs.map((lab) => (
                                            <option value={lab.id}> {lab.name} </option>
                                        ))}
                                    </select>

                                    <br></br>


                                    {/* only allows user to add equipment if lab is selected */}
                                    {selectedLabId.localeCompare("") !== 0 &&

                                        <><label> Equipment Name </label><input type="text" id="ename"></input><br></br><br></br><label>Data Field(s)</label><br></br><button type="button" onClick={addDataField}>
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

                                            <button type="button" onClick={handleAddEquipmentSubmit}> Add Equipment </button>

                                        </>
                                    }

                                </form>

                            </>

                        )
                        }
                    </div>
                    <div>
                        <Toaster position='bottom-center' />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Add;
