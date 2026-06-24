import { useState, useEffect, type ButtonHTMLAttributes, type MouseEventHandler } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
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

    const [selectedValue, setSelectedValue] = useState<string>('');
    const [selectedLabValue, setSelectedLabValue] = useState<string>('');

    // Used to select what item you are adding to the db
    const handleSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedValue(event.target.value);
    };

    // Used to select what lab equipment is added to
    const handleSelectLabChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedLabValue(event.target.value);
    };

    const [dataFieldCount, setDataFieldCount] = useState<number>(3);

    const addDataField = () => {
        setDataFieldCount(dataFieldCount + 1)
    };

    const removeDataField = () => {
        if (dataFieldCount > 0) {
            setDataFieldCount(dataFieldCount - 1)
        }
    };

    const handleAddLabSubmit = () => {

        const labName = (document.getElementById(`lname`) as HTMLInputElement).value;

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
        console.log(payload);
        axios.post("http://3000/api/addLab", payload)
            .then(res => {
                console.log("Lab Posted");
            }).catch(err => console.log("Error: ", err))
    };

    const reccomendedKeys: string[] = ["Description", "Campus", "Building"];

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

export default Add;