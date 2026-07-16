fn main() {
    // Compile both guest programs into ELFs with the SP1 toolchain.
    sp1_build::build_program("../program");
    sp1_build::build_program("../program-spike");
}
