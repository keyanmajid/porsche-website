import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function Counter({ value, suffix }) {

    const ref = useRef();

    useEffect(() => {

        let obj = {
            val:0
        };

        gsap.to(obj,{

            val:value,

            duration:2,

            ease:"power2.out",

            onUpdate:()=>{

                ref.current.innerHTML =
                    Math.floor(obj.val).toLocaleString() + suffix;

            }

        });

    },[]);

    return(

        <h2
        ref={ref}
        className="text-6xl lg:text-7xl font-black text-white">
            0
        </h2>

    );

}