import * as React from "react";
import { WalletButton } from "../Button";
import { trimAddress } from "../../utils";

const Header = ({ address }) => {
  const addressTrimmed = React.useMemo(() => trimAddress(address), [address]);

  return (
    <section>
      <fieldset>
        <div className="fieldset-item">
          <h1>بوابة الدفع الرقمية</h1> {/* تعديل العنوان الرئيسي */}

          <div className="fieldset-item__line-item">
            <WalletButton address={addressTrimmed} fullAdddress={address} />
          </div>
        </div>
      </fieldset>
    </section>
  );
};

export default React.memo(Header);

