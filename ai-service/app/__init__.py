import warnings

# trafilatura menyentuh bagian urllib3 yang tidak dipakai di sini, dan peringatannya membingungkan.
warnings.filterwarnings("ignore", message="SOCKS support in urllib3")
