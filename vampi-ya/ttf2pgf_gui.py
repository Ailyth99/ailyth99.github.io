import wx
import os
import struct
import subprocess
import threading

# --- PGF Reader Helper Classes for Preview ---

class Reader:
    def __init__(self, data):
        self.data = data
        self.ptr = 0

    def get(self, nbit):
        val = 0
        for i in range(nbit):
            byte_idx = self.ptr // 8
            bit_idx = self.ptr % 8
            if byte_idx >= len(self.data):
                break
            val += ((self.data[byte_idx] >> bit_idx) & 1) << i
            self.ptr += 1
        return val

def unrle(comp, length):
    rd = Reader(comp)
    bmp = bytearray(length)
    i = 0
    while i < length:
        nb = rd.get(4)
        if nb < 8:
            val = rd.get(4)
            for _ in range(nb + 1):
                if i < length:
                    bmp[i] = val
                    i += 1
        else:
            for _ in range(16 - nb):
                val = rd.get(4)
                if i < length:
                    bmp[i] = val
                    i += 1
    return bytes(bmp)

class Header:
    def __init__(self, data):
        fmt = "<HH4sIIIIIIBBBBIIIIB64s64sBHHHIIIIIIiiiiiiiiiiHHHBBBB102sIIIIIII"
        expected_size = struct.calcsize(fmt)
        if len(data) < expected_size:
            raise ValueError("Header size too small")
        unpacked = struct.unpack(fmt, data[:expected_size])
        self.header_start = unpacked[0]
        self.header_len = unpacked[1]
        self.pgf_id = unpacked[2].decode('ascii', errors='ignore').strip('\x00')
        self.revision = unpacked[3]
        self.version = unpacked[4]
        self.charmap_len = unpacked[5]
        self.charptr_len = unpacked[6]
        self.charmap_bpe = unpacked[7]
        self.charptr_bpe = unpacked[8]
        self.unk_20 = (unpacked[9], unpacked[10])
        self.bpp = unpacked[11]
        self.unk_23 = unpacked[12]
        self.h_size = unpacked[13]
        self.v_size = unpacked[14]
        self.h_res = unpacked[15]
        self.v_res = unpacked[16]
        self.unk_34 = unpacked[17]
        self.font_name = unpacked[18].decode('utf-8', errors='ignore').strip('\x00')
        self.font_type = unpacked[19].decode('utf-8', errors='ignore').strip('\x00')
        self.unk_B5 = unpacked[20]
        self.charmap_min = unpacked[21]
        self.charmap_max = unpacked[22]
        self.unk_BA = unpacked[23]
        self.unk_BC = unpacked[24]
        self.unk_C0 = unpacked[25]
        self.unk_C4 = unpacked[26]
        self.unk_C8 = unpacked[27]
        self.unk_CC = unpacked[28]
        self.unk_D0 = unpacked[29]
        self.ascender = unpacked[30]
        self.descender = unpacked[31]
        self.max_h_bearingX = unpacked[32]
        self.max_h_bearingY = unpacked[33]
        self.min_v_bearingX = unpacked[34]
        self.max_v_bearingY = unpacked[35]
        self.max_h_advance = unpacked[36]
        self.max_v_advance = unpacked[37]
        self.max_h_dimension = unpacked[38]
        self.max_v_dimension = unpacked[39]
        self.max_glyph_w = unpacked[40]
        self.max_glyph_h = unpacked[41]
        self.charptr_scale = unpacked[42]
        self.dimension_len = unpacked[43]
        self.bearingX_len = unpacked[44]
        self.bearingY_len = unpacked[45]
        self.advance_len = unpacked[46]
        self.shadowmap_len = unpacked[48]
        self.shadowmap_bpe = unpacked[49]
        self.unk_174 = unpacked[50]
        self.shadowscale_x = unpacked[51]
        self.shadowscale_y = unpacked[52]
        self.unk_180 = unpacked[53]
        self.unk_184 = unpacked[54]

class Glyph:
    def __init__(self, ucs, w, h, left, top, dim, bx, by, adv, bmp):
        self.ucs = ucs
        self.w = w
        self.h = h
        self.left = left
        self.top = top
        self.dim = dim
        self.bx = bx
        self.by = by
        self.adv = adv
        self.bmp = bmp

class Loader:
    def __init__(self, path):
        with open(path, "rb") as f:
            self.data = f.read()
        self.hdr = Header(self.data)
        
        offset = self.hdr.header_len
        self.dims = self.read_metrics(offset, self.hdr.dimension_len)
        offset += self.hdr.dimension_len * 8
        self.bxs = self.read_metrics(offset, self.hdr.bearingX_len)
        offset += self.hdr.bearingX_len * 8
        self.bys = self.read_metrics(offset, self.hdr.bearingY_len)
        offset += self.hdr.bearingY_len * 8
        self.advs = self.read_metrics(offset, self.hdr.advance_len)
        offset += self.hdr.advance_len * 8
        
        if self.hdr.shadowmap_len > 0:
            shadow_bytes_len = ((self.hdr.shadowmap_len * self.hdr.shadowmap_bpe + 31) // 32) * 4
            offset += shadow_bytes_len
            
        cmap_bytes_len = ((self.hdr.charmap_len * self.hdr.charmap_bpe + 31) // 32) * 4
        cmap_data = self.data[offset : offset + cmap_bytes_len]
        rd = Reader(cmap_data)
        self.charmap = [rd.get(self.hdr.charmap_bpe) for _ in range(self.hdr.charmap_len)]
        offset += cmap_bytes_len
        
        cptr_bytes_len = ((self.hdr.charptr_len * self.hdr.charptr_bpe + 31) // 32) * 4
        cptr_data = self.data[offset : offset + cptr_bytes_len]
        rd = Reader(cptr_data)
        self.charptr = [rd.get(self.hdr.charptr_bpe) * self.hdr.charptr_scale for _ in range(self.hdr.charptr_len)]
        offset += cptr_bytes_len
        self.glyph_offset = offset
        self.chars = {}

    def read_metrics(self, offset, count):
        table = []
        for i in range(count):
            h, v = struct.unpack("<ii", self.data[offset + i*8 : offset + (i+1)*8])
            table.append((h, v))
        return table

    def get_glyph(self, ucs):
        if ucs in self.chars:
            return self.chars[ucs]
            
        if ucs < self.hdr.charmap_min or ucs > self.hdr.charmap_max:
            return None
            
        cmap_idx = ucs - self.hdr.charmap_min
        ptr_idx = self.charmap[cmap_idx]
        if ptr_idx >= self.hdr.charptr_len:
            return None
            
        g_off = self.glyph_offset + self.charptr[ptr_idx]
        rd = Reader(self.data[g_off : g_off + 128])
        
        size = rd.get(14)
        w = rd.get(7)
        h = rd.get(7)
        left = rd.get(7)
        top = rd.get(7)
        flag = rd.get(6)
        
        if left > 63: left -= 128
        if top > 63: top -= 128
        
        shadow_flag = rd.get(7)
        shadow_id = rd.get(9)
        
        if flag & 0x04:
            dim = self.dims[rd.get(8)]
        else:
            dim_h = rd.get(32)
            dim_v = rd.get(32)
            if dim_h >= 0x80000000: dim_h -= 0x100000000
            if dim_v >= 0x80000000: dim_v -= 0x100000000
            dim = (dim_h, dim_v)
            
        if flag & 0x08:
            bx = self.bxs[rd.get(8)]
        else:
            bx_h = rd.get(32)
            bx_v = rd.get(32)
            if bx_h >= 0x80000000: bx_h -= 0x100000000
            if bx_v >= 0x80000000: bx_v -= 0x100000000
            bx = (bx_h, bx_v)
            
        if flag & 0x10:
            by = self.bys[rd.get(8)]
        else:
            by_h = rd.get(32)
            by_v = rd.get(32)
            if by_h >= 0x80000000: by_h -= 0x100000000
            if by_v >= 0x80000000: by_v -= 0x100000000
            by = (by_h, by_v)
            
        if flag & 0x20:
            adv = self.advs[rd.get(8)]
        else:
            adv_h = rd.get(32)
            adv_v = rd.get(32)
            if adv_h >= 0x80000000: adv_h -= 0x100000000
            if adv_v >= 0x80000000: adv_v -= 0x100000000
            adv = (adv_h, adv_v)
            
        byte_offset = rd.ptr // 8
        rle_start = g_off + byte_offset
        rle_end = g_off + size
        rle_bytes = self.data[rle_start : rle_end]
        
        bmp = unrle(rle_bytes, w * h)
        g = Glyph(ucs, w, h, left, top, dim, bx, by, adv, bmp)
        self.chars[ucs] = g
        return g

# --- Font Preview Dialog ---

class PreviewDialog(wx.Dialog):
    def __init__(self, parent, pgf_path):
        super().__init__(parent, title="PGF 字体预览", size=(960, 460))
        self.pgf_path = pgf_path
        self.loader = None
        self.preview_text = "新建存档 选择 确定 Start Game Options 123"
        
        try:
            self.loader = Loader(pgf_path)
        except Exception as e:
            wx.MessageBox(f"无法加载 PGF 字体:\n{str(e)}", "错误", wx.OK | wx.ICON_ERROR)
            self.Destroy()
            return
            
        self.InitUI()
        
    def InitUI(self):
        panel = wx.Panel(self)
        vbox = wx.BoxSizer(wx.VERTICAL)

        # Input row
        hbox = wx.BoxSizer(wx.HORIZONTAL)
        hbox.Add(wx.StaticText(panel, label="预览文本:"), flag=wx.ALIGN_CENTER_VERTICAL | wx.LEFT, border=10)
        self.text_ctrl = wx.TextCtrl(panel, value=self.preview_text)
        self.text_ctrl.Bind(wx.EVT_TEXT, self.OnTextChange)
        hbox.Add(self.text_ctrl, proportion=1, flag=wx.EXPAND | wx.LEFT | wx.RIGHT, border=10)
        vbox.Add(hbox, flag=wx.EXPAND | wx.TOP | wx.BOTTOM, border=10)

        # Main content: info panel (left) + preview (right)
        content = wx.BoxSizer(wx.HORIZONTAL)

        # --- Info panel (left, fixed width) ---
        info_box = wx.StaticBox(panel, label="PGF 参数信息")
        info_sizer = wx.StaticBoxSizer(info_box, wx.VERTICAL)
        self.info_ctrl = wx.TextCtrl(panel, style=wx.TE_MULTILINE | wx.TE_READONLY | wx.HSCROLL, size=(330, 240))
        self.info_ctrl.SetFont(wx.Font(9, wx.FONTFAMILY_MODERN, wx.FONTSTYLE_NORMAL, wx.FONTWEIGHT_NORMAL))
        self.info_ctrl.SetValue(self.build_info_text())
        info_sizer.Add(self.info_ctrl, proportion=1, flag=wx.EXPAND | wx.ALL, border=5)
        content.Add(info_sizer, flag=wx.EXPAND | wx.LEFT | wx.BOTTOM, border=10)

        # --- Preview Area Panel (right, expandable) ---
        prev_box = wx.StaticBox(panel, label="字形预览")
        prev_sizer = wx.StaticBoxSizer(prev_box, wx.VERTICAL)
        self.draw_panel = wx.Panel(panel, size=(560, 240), style=wx.SIMPLE_BORDER)
        self.draw_panel.SetBackgroundColour(wx.Colour(30, 30, 30))
        self.draw_panel.Bind(wx.EVT_PAINT, self.OnPaint)
        prev_sizer.Add(self.draw_panel, proportion=1, flag=wx.EXPAND | wx.ALL, border=5)
        content.Add(prev_sizer, proportion=1, flag=wx.EXPAND | wx.LEFT | wx.RIGHT | wx.BOTTOM, border=10)

        vbox.Add(content, proportion=1, flag=wx.EXPAND)
        panel.SetSizer(vbox)
        self.Centre()

    def build_info_text(self):
        if not self.loader:
            return "Failed to load PGF"
        h = self.loader.hdr
        L = []

        def px(v):
            return f"{v}  ({v / 64.0:.2f} px)"

        def us(v):
            if 0x20 <= v <= 0x10FFFF:
                c = chr(v)
                if c.isprintable():
                    return f"U+{v:04X}  ({c})"
            return f"U+{v:04X}"

        valid = sum(1 for p in self.loader.charmap if p < h.charptr_len)
        try:
            fsize = os.path.getsize(self.pgf_path)
            fsz = f"{fsize}  ({fsize / 1024:.1f} KB)"
        except Exception:
            fsz = "N/A"

        L.append("=== Basic Info ===")
        L.append(f"PGF ID:        {h.pgf_id}")
        L.append(f"Revision:      {h.revision}")
        L.append(f"Version:       {h.version}")
        L.append(f"Font Name:     {h.font_name}")
        L.append(f"Font Type:     {h.font_type}")
        L.append(f"BPP:           {h.bpp}")
        L.append(f"File Size:     {fsz}")
        L.append("")
        L.append("=== Charmap ===")
        L.append(f"Charmap Min:   {us(h.charmap_min)}")
        L.append(f"Charmap Max:   {us(h.charmap_max)}")
        L.append(f"Charmap Len:   {h.charmap_len}")
        L.append(f"Charptr Len:   {h.charptr_len}")
        L.append(f"Valid Glyphs:  {valid}")
        L.append(f"Charmap BPE:   {h.charmap_bpe}")
        L.append(f"Charptr BPE:   {h.charptr_bpe}")
        L.append(f"Charptr Scale: {h.charptr_scale}")
        L.append("")
        L.append("=== Font Size ===")
        L.append(f"H Size:  {h.h_size}")
        L.append(f"V Size:  {h.v_size}")
        L.append(f"H Res:   {h.h_res}")
        L.append(f"V Res:   {h.v_res}")
        L.append("")
        L.append("=== Layout (26.6) ===")
        L.append(f"Ascender:       {px(h.ascender)}")
        L.append(f"Descender:      {px(h.descender)}")
        L.append(f"Max H BearingX: {px(h.max_h_bearingX)}")
        L.append(f"Max H BearingY: {px(h.max_h_bearingY)}")
        L.append(f"Min V BearingX: {px(h.min_v_bearingX)}")
        L.append(f"Max V BearingY: {px(h.max_v_bearingY)}")
        L.append(f"Max H Advance:  {px(h.max_h_advance)}")
        L.append(f"Max V Advance:  {px(h.max_v_advance)}")
        L.append(f"Max H Dim:      {px(h.max_h_dimension)}")
        L.append(f"Max V Dim:      {px(h.max_v_dimension)}")
        L.append("")
        L.append("=== Glyph Size ===")
        L.append(f"Max Glyph W: {h.max_glyph_w}")
        L.append(f"Max Glyph H: {h.max_glyph_h}")
        L.append("")
        L.append("=== Metrics Tables ===")
        L.append(f"Dimension Len: {h.dimension_len}")
        L.append(f"BearingX Len:  {h.bearingX_len}")
        L.append(f"BearingY Len:  {h.bearingY_len}")
        L.append(f"Advance Len:   {h.advance_len}")
        L.append("")
        L.append("=== Shadow Map ===")
        L.append(f"Shadowmap Len:  {h.shadowmap_len}")
        L.append(f"Shadowmap BPE:  {h.shadowmap_bpe}")
        L.append(f"Shadow Scale X: {h.shadowscale_x}")
        L.append(f"Shadow Scale Y: {h.shadowscale_y}")
        return "\n".join(L)
        
    def OnTextChange(self, event):
        self.preview_text = self.text_ctrl.GetValue()
        self.draw_panel.Refresh()
        
    def OnPaint(self, event):
        dc = wx.PaintDC(self.draw_panel)
        w_panel, h_panel = self.draw_panel.GetClientSize()
        
        # Create a double-buffered bitmap to avoid flickering
        bmp = wx.Bitmap(w_panel, h_panel)
        mem_dc = wx.MemoryDC(bmp)
        
        # Draw dark background
        mem_dc.SetBackground(wx.Brush(wx.Colour(30, 30, 30)))
        mem_dc.Clear()
        
        # Draw baseline guide line (subtle red-brown)
        baseline_y = h_panel // 2 + 10
        mem_dc.SetPen(wx.Pen(wx.Colour(100, 60, 60), 1, wx.PENSTYLE_DOT))
        mem_dc.DrawLine(0, baseline_y, w_panel, baseline_y)
        
        if not self.loader:
            dc.Blit(0, 0, w_panel, h_panel, mem_dc, 0, 0)
            mem_dc.SelectObject(wx.NullBitmap)
            return
            
        cursor_x = 20.0
        
        # Draw each char
        for char in self.preview_text:
            ucs = ord(char)
            # Find char in charmap
            if ucs < self.loader.hdr.charmap_min or ucs > self.loader.hdr.charmap_max:
                if char == ' ':
                    cursor_x += 8
                else:
                    cursor_x += 10
                continue
                
            cmap_idx = ucs - self.loader.hdr.charmap_min
            ptr_idx = self.loader.charmap[cmap_idx]
            if ptr_idx >= self.loader.hdr.charptr_len:
                if char == ' ':
                    cursor_x += 8
                else:
                    cursor_x += 10
                continue
                
            g = self.loader.get_glyph(ucs)
            if not g:
                continue
                
            # Render glyph bitmap
            if g.w > 0 and g.h > 0:
                img = wx.Image(g.w, g.h)
                # Text color: pure white
                img.SetData(b'\xFF\xFF\xFF' * (g.w * g.h))
                
                # Alpha channel based on pixel values (0 to 15)
                alpha = bytearray(g.w * g.h)
                for i in range(g.w * g.h):
                    alpha[i] = min(g.bmp[i] * 17, 255)
                img.SetAlpha(bytes(alpha))
                
                g_bmp = wx.Bitmap(img)
                
                # coordinates calculation
                draw_x = int(cursor_x) + g.left
                draw_y = baseline_y - g.top
                
                mem_dc.DrawBitmap(g_bmp, draw_x, draw_y, True)
                
            cursor_x += g.adv[0] / 64.0
            
        dc.Blit(0, 0, w_panel, h_panel, mem_dc, 0, 0)
        mem_dc.SelectObject(wx.NullBitmap)


# --- Main UI Frame ---

class Frame(wx.Frame):
    def __init__(self):
        super().__init__(None, title="TTF to PGF 转换工具", size=(700, 720))
        self.InitUI()
        
    def InitUI(self):
        panel = wx.Panel(self)
        main_sizer = wx.BoxSizer(wx.VERTICAL)
        
        # Grid for file paths
        grid = wx.FlexGridSizer(rows=5, cols=3, vgap=10, hgap=10)
        grid.AddGrowableCol(1, 1)
        
        # TTF File
        grid.Add(wx.StaticText(panel, label="输入 TTF 字体:"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.ttf_ctrl = wx.TextCtrl(panel)
        grid.Add(self.ttf_ctrl, flag=wx.EXPAND)
        btn_ttf = wx.Button(panel, label="浏览...")
        btn_ttf.Bind(wx.EVT_BUTTON, self.OnBrowseTTF)
        grid.Add(btn_ttf)
        
        # PGF Output
        grid.Add(wx.StaticText(panel, label="输出 PGF 路径:"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.pgf_ctrl = wx.TextCtrl(panel)
        grid.Add(self.pgf_ctrl, flag=wx.EXPAND)
        btn_pgf = wx.Button(panel, label="浏览...")
        btn_pgf.Bind(wx.EVT_BUTTON, self.OnBrowsePGF)
        grid.Add(btn_pgf)
        
        # UCS List
        grid.Add(wx.StaticText(panel, label="字符 TXT (可选):"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.ucs_ctrl = wx.TextCtrl(panel)
        grid.Add(self.ucs_ctrl, flag=wx.EXPAND)
        btn_ucs = wx.Button(panel, label="浏览...")
        btn_ucs.Bind(wx.EVT_BUTTON, self.OnBrowseUCS)
        grid.Add(btn_ucs)

        # Clone Template PGF
        grid.Add(wx.StaticText(panel, label="模板 PGF (可选):"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.tpl_ctrl = wx.TextCtrl(panel)
        grid.Add(self.tpl_ctrl, flag=wx.EXPAND)
        btn_tpl = wx.Button(panel, label="浏览...")
        btn_tpl.Bind(wx.EVT_BUTTON, self.OnBrowseTPL)
        grid.Add(btn_tpl)
        
        # Fallback TTF File
        grid.Add(wx.StaticText(panel, label="回退字体 (可选):"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.fal_ctrl = wx.TextCtrl(panel)
        grid.Add(self.fal_ctrl, flag=wx.EXPAND)
        btn_fal = wx.Button(panel, label="浏览...")
        btn_fal.Bind(wx.EVT_BUTTON, self.OnBrowseFAL)
        grid.Add(btn_fal)
        
        main_sizer.Add(grid, flag=wx.EXPAND|wx.ALL, border=15)
        
        # Options row 1
        row1 = wx.BoxSizer(wx.HORIZONTAL)
        
        row1.Add(wx.StaticText(panel, label="渲染字号:"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.size_ctrl = wx.TextCtrl(panel, value="18", size=(50, -1))
        row1.Add(self.size_ctrl, flag=wx.LEFT|wx.RIGHT, border=5)
        
        row1.Add(wx.StaticText(panel, label="CJK 网格方盒(例 18x20):"), flag=wx.ALIGN_CENTER_VERTICAL|wx.LEFT, border=15)
        self.cell_ctrl = wx.TextCtrl(panel, value="18x20", size=(80, -1))
        row1.Add(self.cell_ctrl, flag=wx.LEFT, border=5)
        
        self.cjk_chk = wx.CheckBox(panel, label="启用 CJK 越界平移裁剪")
        self.cjk_chk.SetValue(True)
        row1.Add(self.cjk_chk, flag=wx.LEFT|wx.ALIGN_CENTER_VERTICAL, border=20)

        self.old_fmt_chk = wx.CheckBox(panel, label="兼容旧版 libfont (2005)")
        self.old_fmt_chk.SetValue(False)
        self.old_fmt_chk.SetToolTip("生成旧格式 PGF，复制模板的阴影图数据。\n需要指定模板 PGF。\n用于绕过 HLE 的实机汉化方案。")
        row1.Add(self.old_fmt_chk, flag=wx.LEFT|wx.ALIGN_CENTER_VERTICAL, border=20)
 
        main_sizer.Add(row1, flag=wx.EXPAND|wx.LEFT|wx.RIGHT|wx.BOTTOM, border=15)
        
        # Options row 2
        row2 = wx.BoxSizer(wx.HORIZONTAL)
        
        row2.Add(wx.StaticText(panel, label="基线 Ascender (覆盖):"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.asc_ctrl = wx.TextCtrl(panel, value="1013", size=(60, -1))
        row2.Add(self.asc_ctrl, flag=wx.LEFT|wx.RIGHT, border=5)
        
        row2.Add(wx.StaticText(panel, label="基线 Descender (覆盖):"), flag=wx.ALIGN_CENTER_VERTICAL|wx.LEFT, border=15)
        self.desc_ctrl = wx.TextCtrl(panel, value="-139", size=(60, -1))
        row2.Add(self.desc_ctrl, flag=wx.LEFT|wx.RIGHT, border=5)
 
        row2.Add(wx.StaticText(panel, label="CJK 宽度上限:"), flag=wx.ALIGN_CENTER_VERTICAL|wx.LEFT, border=15)
        self.limit_ctrl = wx.TextCtrl(panel, value="18", size=(50, -1))
        row2.Add(self.limit_ctrl, flag=wx.LEFT, border=5)
 
        main_sizer.Add(row2, flag=wx.EXPAND|wx.LEFT|wx.RIGHT|wx.BOTTOM, border=15)
        
        # Options row 3
        row3 = wx.BoxSizer(wx.HORIZONTAL)
        
        row3.Add(wx.StaticText(panel, label="X轴偏移量 (Shift X):"), flag=wx.ALIGN_CENTER_VERTICAL)
        self.sfx_ctrl = wx.TextCtrl(panel, value="0", size=(50, -1))
        row3.Add(self.sfx_ctrl, flag=wx.LEFT|wx.RIGHT, border=5)
        
        row3.Add(wx.StaticText(panel, label="Y轴偏移量 (Shift Y):"), flag=wx.ALIGN_CENTER_VERTICAL|wx.LEFT, border=15)
        self.sfy_ctrl = wx.TextCtrl(panel, value="0", size=(50, -1))
        row3.Add(self.sfy_ctrl, flag=wx.LEFT|wx.RIGHT, border=5)
        
        row3.Add(wx.StaticText(panel, label="右侧边缘填充 (Pad Right):"), flag=wx.ALIGN_CENTER_VERTICAL|wx.LEFT, border=15)
        self.pdr_ctrl = wx.TextCtrl(panel, value="0", size=(50, -1))
        row3.Add(self.pdr_ctrl, flag=wx.LEFT, border=5)
        
        row3.Add(wx.StaticText(panel, label="加粗强度 (像素):"), flag=wx.ALIGN_CENTER_VERTICAL|wx.LEFT, border=15)
        self.bld_ctrl = wx.TextCtrl(panel, value="0", size=(50, -1))
        row3.Add(self.bld_ctrl, flag=wx.LEFT, border=5)
 
        main_sizer.Add(row3, flag=wx.EXPAND|wx.LEFT|wx.RIGHT|wx.BOTTOM, border=15)
        
        # Explanatory prompt box
        help_box = wx.StaticBox(panel, label="模式说明提示")
        help_sizer = wx.StaticBoxSizer(help_box, wx.VERTICAL)
        help_text = (
            "1. 纯净生成模式：请保持【模板 PGF】为空。转换出的 PGF 字体 100% 仅由您的 TTF 渲染生成，不掺杂任何旧字模。\n"
            "2. 模板缝合模式：如果指定了【模板 PGF】（如原版 jpn0.pgf），工具会复制原版的所有排版参数，\n"
            "   且当新字体缺字时会自动回退使用原版的字模像素，以实现最高的游戏稳定兼容性。\n"
            "3. 纯净克隆尺寸：不选模板，但输入“基线 Ascender: 1013”与“Descender: -139”，可在生成纯净字体的同时保持原版排线。\n"
            "4. 回退字体选项：可指定回退字体（如微软雅黑），当主字体不包含某个字符时，将调用回退字体渲染补全。\n"
            "5. 兼容旧版 libfont：勾选后生成 2005 年旧格式 PGF。若指定【模板 PGF】则复制其阴影表与参数，\n"
            "   若不指定则自动生成默认阴影表。在此模式下仍可自定义字符集与宽高尺寸。"
        )
        help_lbl = wx.StaticText(panel, label=help_text)
        help_lbl.SetForegroundColour(wx.Colour(100, 100, 100)) # Gray text
        help_sizer.Add(help_lbl, flag=wx.ALL, border=5)
        main_sizer.Add(help_sizer, flag=wx.EXPAND|wx.LEFT|wx.RIGHT|wx.BOTTOM, border=15)
        
        # Action Buttons Sizer
        btn_sizer = wx.BoxSizer(wx.HORIZONTAL)
        
        self.btn_run = wx.Button(panel, label="开始转换字体")
        self.btn_run.Bind(wx.EVT_BUTTON, self.OnRun)
        btn_sizer.Add(self.btn_run, flag=wx.RIGHT, border=15)
        
        self.btn_prev = wx.Button(panel, label="预览 PGF 字体")
        self.btn_prev.Bind(wx.EVT_BUTTON, self.OnPreview)
        btn_sizer.Add(self.btn_prev)
        
        main_sizer.Add(btn_sizer, flag=wx.ALIGN_CENTER|wx.BOTTOM, border=10)
        
        # Output Log Box
        main_sizer.Add(wx.StaticText(panel, label="控制台执行日志:"), flag=wx.LEFT, border=15)
        self.log_ctrl = wx.TextCtrl(panel, style=wx.TE_MULTILINE|wx.TE_READONLY|wx.HSCROLL)
        main_sizer.Add(self.log_ctrl, proportion=1, flag=wx.EXPAND|wx.ALL, border=15)
        
        panel.SetSizer(main_sizer)
        self.Centre()
        
    def OnBrowseTTF(self, event):
        dlg = wx.FileDialog(self, "选择输入字体", wildcard="字体文件 (*.ttf;*.otf)|*.ttf;*.otf|所有文件 (*)|*", style=wx.FD_OPEN|wx.FD_FILE_MUST_EXIST)
        if dlg.ShowModal() == wx.ID_OK:
            self.ttf_ctrl.SetValue(dlg.GetPath())
            path = dlg.GetPath()
            suggested = os.path.splitext(path)[0] + ".pgf"
            self.pgf_ctrl.SetValue(suggested)
        dlg.Destroy()
        
    def OnBrowsePGF(self, event):
        dlg = wx.FileDialog(self, "保存输出 PGF 字体", wildcard="PGF files (*.pgf)|*.pgf", style=wx.FD_SAVE|wx.FD_OVERWRITE_PROMPT)
        if dlg.ShowModal() == wx.ID_OK:
            self.pgf_ctrl.SetValue(dlg.GetPath())
        dlg.Destroy()
        
    def OnBrowseUCS(self, event):
        dlg = wx.FileDialog(self, "选择字符 TXT 列表", wildcard="Text files (*.txt)|*.txt", style=wx.FD_OPEN|wx.FD_FILE_MUST_EXIST)
        if dlg.ShowModal() == wx.ID_OK:
            self.ucs_ctrl.SetValue(dlg.GetPath())
        dlg.Destroy()

    def OnBrowseTPL(self, event):
        dlg = wx.FileDialog(self, "选择模板 PGF 字体", wildcard="PGF files (*.pgf)|*.pgf", style=wx.FD_OPEN|wx.FD_FILE_MUST_EXIST)
        if dlg.ShowModal() == wx.ID_OK:
            self.tpl_ctrl.SetValue(dlg.GetPath())
        dlg.Destroy()

    def OnBrowseFAL(self, event):
        dlg = wx.FileDialog(self, "选择回退字体", wildcard="字体文件 (*.ttf;*.ttc;*.otf)|*.ttf;*.ttc;*.otf|所有文件 (*)|*", style=wx.FD_OPEN|wx.FD_FILE_MUST_EXIST)
        if dlg.ShowModal() == wx.ID_OK:
            self.fal_ctrl.SetValue(dlg.GetPath())
        dlg.Destroy()
        
    def OnPreview(self, event):
        default_dir = ""
        default_file = ""
        pgf_val = self.pgf_ctrl.GetValue().strip()
        if pgf_val:
            default_dir = os.path.dirname(pgf_val)
            default_file = os.path.basename(pgf_val)
            
        dlg_file = wx.FileDialog(
            self, 
            "选择要预览的 PGF 字体", 
            defaultDir=default_dir,
            defaultFile=default_file,
            wildcard="所有文件 (*)|*", 
            style=wx.FD_OPEN | wx.FD_FILE_MUST_EXIST
        )
        
        if dlg_file.ShowModal() == wx.ID_OK:
            path = dlg_file.GetPath()
            dlg_file.Destroy()
            
            dlg = PreviewDialog(self, path)
            dlg.ShowModal()
            dlg.Destroy()
        else:
            dlg_file.Destroy()

    def OnRun(self, event):
        ttf = self.ttf_ctrl.GetValue().strip()
        pgf = self.pgf_ctrl.GetValue().strip()
        
        if not ttf or not pgf:
            wx.MessageBox("请输入 TTF 文件路径 and PGF 输出路径。", "错误", wx.OK|wx.ICON_ERROR)
            return
            
        args = ["python", "ttf2pgf.py", ttf, pgf]
        
        fsize = self.size_ctrl.GetValue().strip()
        if fsize:
            args.extend(["--font-size", fsize])
            
        cell = self.cell_ctrl.GetValue().strip()
        if cell:
            args.extend(["--cell-size", cell])
            
        if self.cjk_chk.GetValue():
            args.append("--cjk-fix")
            
        lim = self.limit_ctrl.GetValue().strip()
        if lim:
            args.extend(["--cjk-limit", lim])
            
        asc = self.asc_ctrl.GetValue().strip()
        if asc:
            args.extend(["--ascender", asc])
            
        desc = self.desc_ctrl.GetValue().strip()
        if desc:
            args.extend(["--descender", desc])
            
        ucs = self.ucs_ctrl.GetValue().strip()
        if ucs:
            args.extend(["--ucs-list", ucs])
            
        tpl = self.tpl_ctrl.GetValue().strip()
        if tpl:
            args.extend(["--clone-metrics", tpl])
            
        fal = self.fal_ctrl.GetValue().strip()
        if fal:
            args.extend(["--fallback-ttf", fal])
            
        sfx = self.sfx_ctrl.GetValue().strip()
        if sfx and sfx != "0":
            args.extend(["--shift-x", sfx])
            
        sfy = self.sfy_ctrl.GetValue().strip()
        if sfy and sfy != "0":
            args.extend(["--shift-y", sfy])
            
        pdr = self.pdr_ctrl.GetValue().strip()
        if pdr and pdr != "0":
            args.extend(["--pad-right", pdr])
            
        bld = self.bld_ctrl.GetValue().strip()
        if bld and bld != "0":
            args.extend(["--bold", bld])

        if self.old_fmt_chk.GetValue():
            args.append("--old-format")
            
        self.btn_run.Disable()
        self.log_ctrl.Clear()
        self.log_ctrl.AppendText(f"Executing: {' '.join(args)}\n\n")
        
        thread = threading.Thread(target=self.RunProcess, args=(args,))
        thread.daemon = True
        thread.start()
        
    def RunProcess(self, args):
        try:
            startupinfo = None
            if os.name == 'nt':
                startupinfo = subprocess.STARTUPINFO()
                startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
                
            process = subprocess.Popen(
                args,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
                encoding='utf-8',
                errors='replace',
                startupinfo=startupinfo
            )
            
            while True:
                line = process.stdout.readline()
                if not line:
                    break
                wx.CallAfter(self.log_ctrl.AppendText, line)
                
            process.wait()
            ret = process.returncode
            if ret == 0:
                wx.CallAfter(self.log_ctrl.AppendText, "\nConversion completed successfully!\n")
                wx.CallAfter(wx.MessageBox, "字体转换成功！", "成功", wx.OK|wx.ICON_INFORMATION)
            else:
                wx.CallAfter(self.log_ctrl.AppendText, f"\nProcess exited with error code: {ret}\n")
                wx.CallAfter(wx.MessageBox, f"字体转换失败，退出码: {ret}", "错误", wx.OK|wx.ICON_ERROR)
                
        except Exception as e:
            wx.CallAfter(self.log_ctrl.AppendText, f"\nException occurred: {str(e)}\n")
            wx.CallAfter(wx.MessageBox, f"启动转换进程失败:\n{str(e)}", "错误", wx.OK|wx.ICON_ERROR)
            
        finally:
            wx.CallAfter(self.btn_run.Enable)

class App(wx.App):
    def OnInit(self):
        frame = Frame()
        frame.Show()
        return True

if __name__ == '__main__':
    app = App()
    app.MainLoop()
