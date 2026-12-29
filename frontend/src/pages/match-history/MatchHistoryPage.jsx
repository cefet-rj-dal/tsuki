import React from "react";
import Navbar from "../../components/navbar/Navbar";
import MatchHistory from "../../components/match-history/MatchHistory";
import "./matchHistoryPage.css";

export default function MatchHistoryPage() {
    return (
        <div>
            <Navbar />

            <div className="container-homepage-history">
                <div className="container-history">
                    <MatchHistory onBack={() => window.history.back()} />
                </div>
            </div>
        </div>
    );
}
