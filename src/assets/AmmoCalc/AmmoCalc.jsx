import { useState, useEffect } from "react";
import "./AmmoCalc.css";
import AmmoGraph from "./graphs/AmmoGraph.jsx";

const ammoList = ["M995", "M62", "DVC12", "BS", "7.62 AP"];
const toolTabs = ["Price", "Graph", "Prediction", "Settings"];

const AmmoCalc = () => {
    const [selectedAmmo, setSelectedAmmo] = useState(ammoList[0]);
    const [activeTab, setActiveTab] = useState(toolTabs[0]);
    const [price, setPrice] = useState("");
    const [ammoHistory, setAmmoHistory] = useState({});
    const [username, setUsername] = useState("");

    // Load from localStorage
    useEffect(() => {
        const storedHistory = localStorage.getItem("ammoHistory");
        const storedUser = localStorage.getItem("username");
        const theme = localStorage.getItem("theme");
        if (storedHistory) setAmmoHistory(JSON.parse(storedHistory));
        if (storedUser) setUsername(storedUser);
        if (theme === "dark") document.querySelector(".AmmoCalc").classList.add("dark-mode");
    }, []);

    const saveUsername = (name) => {
        setUsername(name);
        localStorage.setItem("username", name);
    };

    const clearLocalStorage = () => {
        localStorage.clear();
        setAmmoHistory({});
        setUsername("");
        document.querySelector(".AmmoCalc").classList.remove("dark-mode");
    };

    const toggleTheme = () => {
        const root = document.querySelector(".AmmoCalc");
        root.classList.toggle("dark-mode");
        localStorage.setItem("theme", root.classList.contains("dark-mode") ? "dark" : "light");
    };

    return (
        <div className="AmmoCalc">
            <Tabs selectedAmmo={selectedAmmo} setSelectedAmmo={setSelectedAmmo} />
            <ToolBody
                selectedAmmo={selectedAmmo}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                price={price}
                setPrice={setPrice}
                ammoHistory={ammoHistory}
                setAmmoHistory={setAmmoHistory}
                username={username}
                saveUsername={saveUsername}
                clearLocalStorage={clearLocalStorage}
                toggleTheme={toggleTheme}
            />
        </div>
    );
};

const Tabs = ({ selectedAmmo, setSelectedAmmo }) => (
    <div className="Tabs">
        {ammoList.map((ammo) => (
            <button
                key={ammo}
                className={`tab ${selectedAmmo === ammo ? "active" : ""}`}
                onClick={() => setSelectedAmmo(ammo)}
            >
                {ammo}
            </button>
        ))}
    </div>
);

function setUsername(username) {
    console.log(username);
}

const ToolBody = ({
                      selectedAmmo,
                      activeTab,
                      setActiveTab,
                      price,
                      setPrice,
                      ammoHistory,
                      setAmmoHistory,
                      username,
                      saveUsername,
                      clearLocalStorage,
                      toggleTheme,
                  }) => {
    const [timeRange, setTimeRange] = useState("7d");
    const [futureDate, setFutureDate] = useState("");
    const [tempUsername, setTempUsername] = useState(username);

    const savePrice = () => {
        if (!price) return;
        const newEntry = { price: Number(price), date: Date.now() };
        const updatedHistory = {
            ...ammoHistory,
            [selectedAmmo]: [...(ammoHistory[selectedAmmo] || []), newEntry],
        };
        setAmmoHistory(updatedHistory);
        localStorage.setItem("ammoHistory", JSON.stringify(updatedHistory));
        setPrice("");
    };

    const filterByRange = (data) => {
        const now = Date.now();
        const ranges = {
            "24h": 24 * 60 * 60 * 1000,
            "7d": 7 * 24 * 60 * 60 * 1000,
            "30d": 30 * 24 * 60 * 60 * 1000,
        };
        if (timeRange === "all") return data;
        return data.filter((d) => now - d.date <= ranges[timeRange]);
    };

    // Improved Prediction: Linear Regression + Moving Average smoothing
    const predictPrice = (data, futureTime) => {
        if (!data || data.length < 2) return null;

        // Sort by date
        const sorted = data.slice().sort((a, b) => a.date - b.date);

        // Convert dates to "days since first data point"
        const baseTime = sorted[0].date;
        const xs = sorted.map((d) => (d.date - baseTime) / (1000 * 60 * 60 * 24)); // in days
        const ys = sorted.map((d) => d.price);

        const n = xs.length;
        const sumX = xs.reduce((a, b) => a + b, 0);
        const sumY = ys.reduce((a, b) => a + b, 0);
        const sumXY = xs.reduce((sum, x, i) => sum + x * ys[i], 0);
        const sumXX = xs.reduce((sum, x) => sum + x * x, 0);

        const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;

        const futureX = (futureTime - baseTime) / (1000 * 60 * 60 * 24);
        let linearPrediction = slope * futureX + intercept;

        // Moving Average smoothing of last 3 points
        const lastThree = ys.slice(-3);
        const movingAvg = lastThree.reduce((a, b) => a + b, 0) / lastThree.length;

        // Combine linear prediction with moving average (weighted)
        return 0.7 * linearPrediction + 0.3 * movingAvg;
    };

    const filteredData = filterByRange(ammoHistory[selectedAmmo] || []);
    let predictedPrice = null;
    if (futureDate && filteredData.length >= 2) {
        predictedPrice = predictPrice(filteredData, new Date(futureDate).getTime());
    }

    const handleUKDateInput = (e) => {
        const [day, month] = e.target.value.split("/").map(Number);
        const year = new Date().getFullYear();
        const hour = 15;
        const fullDate = new Date(year, month - 1, day, hour, 0, 0);
        setFutureDate(fullDate.toISOString().slice(0, 16));
    };

    return (
        <div className="ToolBody">
            <div className="OptionTab">
                {toolTabs.map((tab) => (
                    <button
                        key={tab}
                        className={`option-tab ${activeTab === tab ? "active" : ""}`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <div className="BodyContent">
                <h3>{selectedAmmo}</h3>

                {activeTab === "Price" && (
                    <div className="price-section">
                        <label>Price:</label>
                        <input
                            type="number"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            placeholder="Enter price..."
                        />
                        <button onClick={savePrice}>Save</button>
                    </div>
                )}

                {activeTab === "Graph" && (
                    <>
                        <div className="time-toggle">
                            {["24h", "7d", "30d", "all"].map((range) => (
                                <button
                                    key={range}
                                    className={timeRange === range ? "active" : ""}
                                    onClick={() => setTimeRange(range)}
                                >
                                    {range}
                                </button>
                            ))}
                        </div>
                        <AmmoGraph data={filteredData} timeRange={timeRange} />
                    </>
                )}

                {activeTab === "Prediction" && (
                    <div className="prediction-section">
                        <label>Predict price on (DD/MM):</label>
                        <input type="text" placeholder="DD/MM" onChange={handleUKDateInput} />
                        {futureDate && (
                            <p>
                                Predicted Price:{" "}
                                {predictedPrice !== null ? predictedPrice.toFixed(2) : "Not enough data"}
                            </p>
                        )}
                        {filteredData.length < 2 && <p>Need at least 2 data points to predict.</p>}
                    </div>
                )}

                {activeTab === "Settings" && (
                    <div className="settings-section">
                        <div className="setting-item">
                            <label>Username:</label>
                            <input
                                type="text"
                                value={tempUsername}
                                onChange={(e) => setTempUsername(e.target.value)}
                                placeholder="Enter username"
                            />
                            <button onClick={() => saveUsername(tempUsername)}>Save</button>
                        </div>

                        <div className="setting-item">
                            <button onClick={() => alert(JSON.stringify(localStorage, null, 2))}>
                                Show localStorage
                            </button>
                        </div>

                        <div className="setting-item">
                            <button onClick={clearLocalStorage}>Clear localStorage</button>
                        </div>

                        <div className="setting-item">
                            <button
                                onClick={() => {
                                    const dataStr = JSON.stringify(localStorage, null, 2);
                                    const blob = new Blob([dataStr], { type: "application/json" });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement("a");
                                    link.href = url;
                                    link.download = "ammo_data_backup.json";
                                    link.click();
                                    URL.revokeObjectURL(url);
                                }}
                            >
                                Export to File
                            </button>
                        </div>

                        <div className="setting-item">
                            <input
                                type="file"
                                accept="application/json"
                                onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (!file) return;
                                    const reader = new FileReader();
                                    reader.onload = (evt) => {
                                        try {
                                            const importedData = JSON.parse(evt.target.result);
                                            Object.keys(importedData).forEach((key) =>
                                                localStorage.setItem(key, importedData[key])
                                            );
                                            if (importedData.ammoHistory)
                                                setAmmoHistory(JSON.parse(importedData.ammoHistory));
                                            if (importedData.username) setUsername(importedData.username);
                                            alert("Data imported successfully!");
                                        } catch (err) {
                                            alert("Invalid file format!");
                                        }
                                    };
                                    reader.readAsText(file);
                                }}
                            />
                        </div>

                        <div className="setting-item">
                            <label>Theme:</label>
                            <button onClick={toggleTheme}>Toggle Light/Dark Mode</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AmmoCalc;