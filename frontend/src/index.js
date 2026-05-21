import React from "react";
import ReactDOM from "react-dom";
import DietTracker from "./components/Diet";
import Layout from "./components/Layout";
import "./index.css";

ReactDOM.render(
  <React.StrictMode>
    <Layout>
      <DietTracker />
    </Layout>
  </React.StrictMode>,
  document.getElementById("root")
);
