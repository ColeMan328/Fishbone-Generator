export type Likelihood =
    | "Highly Likely"
    | "Likely"
    | "Possible"
    | "Unlikely"
    | "Not Very Likely";

export interface Cause {
    id: string;
    title: string;
    likelihood: Likelihood;
    description: string;
    children: Cause[];
}
