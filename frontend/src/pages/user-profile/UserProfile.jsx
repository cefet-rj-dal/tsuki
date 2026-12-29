import Navbar from "../../components/navbar/Navbar";
import UserInfos from "../../components/user-infos/UserInfos";
import "./userProfile.css";

export default function UserProfile() {


    return (

        <div>

            <Navbar />
            <div className="container-homepage">
                <div className="container-profile">
                    <UserInfos />
                </div>
            </div>

        </div>
    )

}